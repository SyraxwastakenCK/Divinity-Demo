/* ---- src/ui/scripture_look.js ---- */
'use strict';
/* ===== How the Holy Book looks =====
   A book as it lay on an altar: bound in red leather with gold pressed into it, leaves of vellum between ruled lines, a title leaf in a frame of ivy,
   initials in gold on penwork, painted roundels for what a chapter is about, a running head over the leaves, more leaves on the left the further
   one has read, silk ribbons, and a cover that is opened. The ornament is drawn by reckoning (tools/scripture/ornament.py), the leather, the chapel
   and the roundels are painted (tools/scripture/look.py; book/b_*.webp) and read when the Book is first opened; until then, or without them,
   the older look beneath stays (scripture_ui.js). */
Object.assign(BookUI,{
  /* ---------- pictures, read once ---------- */
  pics(){if(this.pq)return;this.pq=1;for(const k of['leather','signs','emblem','room','globe']){const i=new Image(),u='book/b_'+k+'.webp';i.onload=()=>{this.d.style.setProperty('--b-'+k,'url('+new URL(u,location.href).href+')');this.d.classList.add('p-'+k)};i.onerror=()=>{};i.src=u}},
  /* ---------- the cover ---------- */
  cover(){const c=this.cv;if(!c||document.body.classList.contains('calm')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    c.querySelector('.ct').innerHTML='<b>'+this.esc(this.tr('The Holy Book'))+'</b><span>'+this.esc(Cosmos.name)+'</span>';c.hidden=false;this.d.classList.remove('cvr');void c.offsetWidth;this.d.classList.add('cvr');clearTimeout(this.ct);this.ct=setTimeout(()=>this.shown(),2050)},
  shown(){clearTimeout(this.ct);if(this.cv)this.cv.hidden=true;this.d.classList.remove('cvr')},
  /* ---------- what stands around the text on this leaf ---------- */
  dress(){const d=this.d,v=this.v,M=this.M||[],ch=v.k==='ch',i=ch?M.findIndex(c=>c.k===v.id):-1,c=M[i],p=ch&&this.part(i),f=!this.pg,tt=v.k==='toc'&&f;d.classList.toggle('ttl',tt);d.classList.toggle('opn',ch&&f);
    const H=this.hd,name=c?this.tr(c.t):v.k==='toc'?this.tr('The Parts of the Book'):'',book=this.tr('The Holy Book of '+Cosmos.name),L=p?this.tr(p.o)+' · '+this.tr(p.t):book,two=this.two;
    H[0].textContent=two?(f?'':L):(f?'':name);H[1].textContent=two?(tt||v.k==='find'||v.k==='new'||f&&this.odd&&this.n===1?'':name):'';
    /* the leaves that are read lie on the left, those that are not on the right */
    const q=v.k==='toc'?this.pg/Math.max(1,this.n)*.02:v.k==='new'?1:ch?(i+(this.pg+1)/this.n)/Math.max(1,M.length):.5,m=two?7:4,a=two?Math.round(1+q*m):0,b=Math.round(1+(1-q)*m),W=[];for(let k=1;k<=Math.max(a,b);k++){const s=k%2?'#d8bd84':'#f0dfb4';if(k<=a)W.push((-k*1.3).toFixed(1)+'px '+(k*.6).toFixed(1)+'px 0 0 '+s);if(k<=b)W.push((k*1.3).toFixed(1)+'px '+(k*.6).toFixed(1)+'px 0 0 '+s)}
    this.pp.style.setProperty('--edge',W.join(',')||'0 0 0 0 #000');d.classList.toggle('more',this.pg<this.n-1||!!this.near(1))},
});
{const M0=BookUI.make;BookUI.make=function(){if(this.d)return;M0.apply(this,arguments);const d=this.d,P=this.pp=d.querySelector('.sb-p');d.classList.add('holy');
   P.insertAdjacentHTML('afterbegin','<i class="sb-v" aria-hidden="true"></i><i class="sb-ru" aria-hidden="true"></i><b class="sb-hd l"></b><b class="sb-hd r"></b><i class="sb-cu" aria-hidden="true"></i>');this.hd=P.querySelectorAll('.sb-hd');
   const c=this.cv=el('div','sb-c');c.hidden=true;c.setAttribute('aria-hidden','true');c.innerHTML='<div class="cv"><div class="cf"><i class="tl"></i><i class="em"></i><div class="ct"></div><i class="cl"></i><i class="cl"></i></div><div class="cb"></div></div>';d.append(c);
   /* the tools: lines of gold pressed into the leather, each with its name */
   const S=(p,w)=>'<svg class="ln" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="'+(w||1.7)+'" stroke-linecap="round" stroke-linejoin="round">'+p+'</g></svg>',
     I=[S('<path d="M20 6C13 8 9 12 7 16c2 4 6 8 13 10M12 16h14M17 12c-1 2-3 3.500-5 4 2 .5 4 2 5 4"/>'),S('<path d="M16 8C12 5 7 5 4 6v19c3-1 8-1 12 2 4-3 9-3 12-2V6c-3-1-8-1-12 2zM16 8v19M7.500 11c2-.4 4-.2 5.500.5M7.500 15c2-.4 4-.2 5.500.5M7.500 19c2-.4 4-.2 5.500.5M24.500 11c-2-.4-4-.2-5.500.5M24.500 15c-2-.4-4-.2-5.500.5"/>'),S('<circle cx="14" cy="13" r="7.500"/><path d="M19.500 18.500l7 7.500M14 9l1.200 2.800L18 13l-2.800 1.200L14 17l-1.200-2.800L10 13l2.800-1.200z"/>'),S('<path d="M27 4C17 5 10 11 9 21l-3 6M9 21c8 1 15-5 18-17M9 21l9-9M12 17l-.5-4M16 14l5-.3M5 28h14"/>'),S('<path d="M9 6h15c-2 2-2 4-2 6v12M9 6c-2 0-4 1.500-4 4h6V9c0-1.500-.8-3-2-3zM11 10v14c0 2-1 3-3 3M8 27h16c2 0 3-1.500 3-3H13c0 1.500-1.500 3-3 3M14 12h5M14 16h5M14 20h5"/>'),S('<path d="M8 8l16 16M24 8L8 24M8 8l3-1M8 8L7 11M24 8l-3-1M24 8l1 3M8 24l-1-3M8 24l3 1M24 24l1-3M24 24l-3 1"/><circle cx="16" cy="16" r="2.200"/>'),S('<path d="M12 6c7 2 11 6 13 10-2 4-6 8-13 10M20 16H6M15 12c1 2 3 3.500 5 4-2 .5-4 2-5 4"/>')],
     T={1:'Contents',2:'Search',3:'Newest',4:'Copy',5:'Close'};
   [...this.r.children].forEach((b,i)=>{const o=b.querySelector('svg');if(o)o.outerHTML=I[i];if(T[i]){const s=b.querySelector('span');s.className='lg';b.insertAdjacentHTML('beforeend','<span class="sm">'+T[i]+'</span>')}});
   /* the rim of a leaf turns it, as a thumb would */
   d.addEventListener('click',e=>{if(this.cv&&!this.cv.hidden)return;const t=e.target;if(!t.closest('.sb-p')||t.closest('a,button,input,label,[data-c],[data-ev],[data-pt],[data-kd]')||getSelection&&String(getSelection()))return;const r=P.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,w=this.two?.07:.13;if(x<w)this.turn(-1);else if(x>1-w)this.turn(1)})};
 const O0=BookUI.open;BookUI.open=function(){const was=this.on,r=O0.apply(this,arguments);if(this.on&&!was){this.pics();this.cover()}return r};
 const C0=BookUI.close;BookUI.close=function(){if(this.cv)this.shown();return C0.apply(this,arguments)};
 const S0=BookUI.show;BookUI.show=function(){const r=S0.apply(this,arguments);if(this.hd)this.dress();return r};
 const D0=BookUI.draw;BookUI.draw=function(){const r=D0.apply(this,arguments),c=this.v.k==='ch'&&this.cc;if(c)this.t.classList.add('b-'+c.b);return r}}
{const s=el('style'),K=['begin','people','crown','sword','scale','holy','sorrow','chain','sign','altar','water','oath','wisdom','name','hand'],LE='linear-gradient(90deg,#7d1712,#c43a2a 45%,#8c1f1a)',G='linear-gradient(100deg,#8a5a14,#f0cd6a 22%,#b97f22 45%,#f7e3a0 62%,#a56b18 82%,#e2b654)';
s.textContent=`#sbk.holy{--tt:'SbTitle','DivTitle',Georgia,serif;--se:'SbText','Alegreya','Palatino Linotype',Palatino,Georgia,serif;--ft:var(--tt);--lea:repeating-linear-gradient(37deg,rgba(255,190,130,.03) 0 2px,rgba(0,0,0,.05) 2px 5px),#5a1a12}
#sbk.p-leather{--lea:var(--b-leather) center/512px}
#sbk.p-room{background:radial-gradient(ellipse at 50% 50%,rgba(20,9,2,.72) 30%,rgba(10,4,1,.25) 80%),var(--b-room) center/cover #120803}
.holy .sb-b{border-radius:9px;background:linear-gradient(90deg,transparent 47.800%,rgba(0,0,0,.45) 49.400%,rgba(255,190,140,.12) 50%,rgba(0,0,0,.45) 50.600%,transparent 52.200%),linear-gradient(160deg,rgba(255,170,110,.14),rgba(0,0,0,.28)),var(--lea);box-shadow:0 0 0 1px #1c0704,inset 0 0 0 4px rgba(20,4,2,.45),inset 0 0 0 5.500px #b98430,inset 0 0 0 8px rgba(20,4,2,.35),inset 0 0 0 8.800px rgba(217,166,46,.55),0 26px 70px rgba(0,0,0,.75)}
.holy .sb-k{opacity:1;width:54px;height:54px}
.holy .sb-p{border-radius:3px;padding:50px 46px 42px;background:radial-gradient(ellipse at 50% 50%,rgba(255,250,232,.55),rgba(206,160,92,.22) 92%),var(--tx-parch) center/420px;box-shadow:var(--edge,0 0 #000),0 3px 16px rgba(0,0,0,.55),inset 0 0 46px rgba(130,80,20,.28)}
/* the ruled lines */
.holy .sb-ru{position:absolute;inset:14px;pointer-events:none;border:1px solid rgba(163,34,26,.42);outline:1px solid rgba(185,132,48,.6);outline-offset:-4px}
.holy.two .sb-ru{right:calc(50% + 22px)}.holy.two .sb-ru:after{content:"";position:absolute;top:-1px;bottom:-1px;left:calc(100% + 45px);width:100%;border:1px solid rgba(163,34,26,.42);outline:1px solid rgba(185,132,48,.6);outline-offset:-4px}
.holy.ttl:not(.two) .sb-ru{display:none}.holy.ttl.two .sb-ru{border-color:transparent;outline:0}
/* the title leaf */
.holy .sb-v{display:none;position:absolute;pointer-events:none;inset:7px}.holy.ttl .sb-v{display:block;border:44px solid transparent;border-image:url("${SB_ORN.vine}") 60 round}.holy.two .sb-v{right:calc(50% + 14px)}
.holy.opn.two .sb-v{display:block;border:0 solid transparent;border-left:34px solid transparent;border-image:url("${SB_ORN.vine}") 60 round;inset:12px auto 12px 5px;width:0}
.holy .sb-t .lf{height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;break-after:column;padding:8px 26px;overflow:hidden}
.holy .sb-t .tt{padding-top:0;margin:0}.holy .sb-t .tt .sb-n{font:italic 19px var(--se)}.holy .sb-t .tt h1{font:400 42px/1.12 var(--tt);color:#8c1f1a;margin:10px 0 8px;letter-spacing:.01em;text-shadow:0 1px 0 #fff2c8}.holy .sb-t .tt h1:first-letter{color:#2b4f8f}
.holy .sb-t .tt em{font:italic 18px/1.4 var(--se);margin-top:10px}
.holy .sb-t .bm{margin:20px 0 0}.holy .sb-t .bm a{border:0;border-radius:0;background:linear-gradient(90deg,transparent,rgba(217,166,46,.28) 20%,rgba(217,166,46,.28) 80%,transparent);border-top:1px solid #b98430;border-bottom:1px solid #b98430;padding:6px 26px 7px;font:20px var(--se)}
/* the running head and the number of the leaf */
.holy .sb-hd{position:absolute;top:22px;left:42px;right:42px;text-align:center;font:400 14px/1.2 var(--tt);color:#8c1f1a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;letter-spacing:.03em}.holy .sb-hd:empty{display:none}.holy .sb-hd:before,.holy .sb-hd:after{content:"❧";color:#b98430;margin:0 .6em;font-family:Georgia,'DejaVu Sans','Segoe UI Symbol',serif;font-size:.95em}.holy .sb-hd:before{display:inline-block;transform:scaleX(-1)}
.holy.two .sb-hd.l{right:calc(50% + 42px)}.holy.two .sb-hd.r{left:calc(50% + 42px)}
.holy .sb-fo{bottom:21px;font:400 13px/1 var(--tt);color:#8c1f1a}.holy .sb-fo.l{left:42px;right:42px;text-align:center}.holy.two .sb-fo.l{right:calc(50% + 42px)}.holy.two .sb-fo.r{left:calc(50% + 42px);right:42px;text-align:center}.holy .sb-fo:not(:empty):before{content:"· "}.holy .sb-fo:not(:empty):after{content:" ·"}.holy.ttl .sb-fo.l{display:none}
/* a corner that wants to be turned */
.holy .sb-cu{display:none;position:absolute;right:0;bottom:0;width:30px;height:30px;pointer-events:none;background:linear-gradient(315deg,#5a1a12 0 47%,rgba(70,35,8,.55) 49%,#e7cf9a 52%,#fff3d2 68%,rgba(240,220,170,0) 72%)}.holy.more .sb-cu{display:block}
/* the roundels */
.holy .sg{display:block;font-style:normal;width:84px;height:84px;margin:4px auto 2px}.holy.p-signs .sg{background:var(--b-signs) 0 0/500% 300% no-repeat}html .holy.p-signs .sg svg.ic{display:none}.holy .sg svg.ic{width:100%!important;height:100%!important;margin:0!important}
${K.map((k,i)=>'.holy .g-'+k+'{background-position:'+(i%5*25)+'% '+((i/5|0)*50)+'%!important}').join('')}
.holy .sg.big{width:190px;height:190px;margin:8px auto 2px}
/* the world on the title leaf: the player's own drawing (tools/scripture/globe.py) */
.holy.p-globe .sg.wd{background:var(--b-globe) center/100% 100% no-repeat}html .holy.p-globe .sg.wd svg.ic{display:none}
.holy .sb-m .sg{width:280px;height:280px}.holy .sb-m{opacity:.2;filter:sepia(.5)}
/* titles */
.holy .sb-t h2{font:400 31px/1.16 var(--tt);color:#7a1a12;margin:4px 0 6px}.holy .sb-t h2:first-letter{color:#2b4f8f}.holy .sb-t .cn{font:400 15px var(--tt);letter-spacing:.05em}.holy .sb-t .sb-n,.holy .sb-t .yr{font:italic 16.500px var(--se)}
.holy .sb-t h3,.holy .sb-t .fm h4,.holy .sb-t .kb h4,.holy .sb-t .ps h4{font-family:var(--tt);font-size:19px;letter-spacing:.01em}.holy .sb-t h3{font-size:22px;color:#8c1f1a}
.holy .sb-t .k0{display:block}.holy.opn .sb-t{}
.holy .k-ch .hd:before,.holy .k-toc .sb-h:before{content:"";display:block;aspect-ratio:400/52;max-width:480px;margin:0 auto 8px;background:url("${SB_ORN.band}") center bottom/100% auto no-repeat}
.holy .sb-t .sb-h{margin:0 0 10px;font-size:25px}
.holy .sb-t .orn path{stroke:#a3221a}
/* the text */
.holy .sb-t{font:400 19.500px/1.46 var(--se);color:#2a1608;font-feature-settings:'onum','liga','dlig' 0}
.holy .sb-t .vn{font:400 12.500px var(--tt);color:#a3221a;vertical-align:.38em}
.holy .sb-t .v1{min-height:98px;position:relative}
.holy .sb-t .dc{font:400 62px/80px var(--tt);width:80px;min-width:80px;height:80px;box-sizing:border-box;padding:0;margin:5px 13px 2px 3px;color:#f7d67c;border:3px solid #c99a35;outline:1px solid #7a4d12;outline-offset:0;background:url("${SB_ORN.fil}") center/100% 100%,radial-gradient(circle at 40% 30%,#3c67ad,#223f78);text-shadow:0 0 2px #40230a,0 1px 1px #40230a,1px 0 1px #40230a,-1px 0 1px #40230a;box-shadow:0 0 0 2.500px #f3e3b6,0 0 0 3.300px #a3221a;text-indent:0;line-height:72px}
.holy .b-sword .dc,.holy .b-scale .dc,.holy .b-crown .dc,.holy .b-chain .dc,.holy .b-hand .dc{background:url("${SB_ORN.fil}") center/100% 100%,radial-gradient(circle at 40% 30%,#b8402c,#7d1a12)}.holy .b-holy .dc,.holy .b-people .dc,.holy .b-sorrow .dc,.holy .b-wisdom .dc{background:url("${SB_ORN.fil}") center/100% 100%,radial-gradient(circle at 40% 30%,#4f7d57,#2a4d35)}
.holy .sb-t .sc{color:#8c1f1a;font-size:1.06em}
.holy .sb-t .in em{font:400 15.500px/1.3 var(--tt)}
.holy .sb-t .am:before{width:120px;height:12px;background:none;content:"❦";font:16px/12px Georgia,'DejaVu Sans',serif;color:#a3221a}
.holy .sb-t .fl-l{background:linear-gradient(rgba(255,250,232,.75),rgba(247,232,194,.55));border:0;outline:1px solid #b98430;outline-offset:-5px;box-shadow:0 1px 5px rgba(80,40,5,.35);padding:16px 18px 10px}
.holy .sb-t .f-h{border-image:linear-gradient(#a3221a,#d9a62e,#a3221a) 1;border-width:0 2px}
.holy .mn,.holy .dw{box-shadow:none}
/* the list of the chapters */
.holy .sb-t button{font:19px/1.25 var(--se);border-bottom:1px solid rgba(185,132,48,.45)}
.holy .sb-t .pt{grid-template-columns:54px 1fr;padding:8px 6px;border-bottom:1px solid #b98430}.holy .sb-t .pt .sg{grid-row:1/3;grid-column:1;width:50px;height:50px;margin:0}.holy .sb-t .pt b{font:400 19px/1.18 var(--tt);color:#7a1a12}.holy .sb-t .pt small{font:italic 15.500px var(--se)}.holy .sb-t .pt em{font-size:15.500px}
.holy .sb-t .pt.on{background:linear-gradient(90deg,rgba(217,166,46,.34),rgba(217,166,46,.06))}
.holy .tr .sg{grid-column:2;grid-row:1/3;width:32px;height:32px;margin:0}.holy .tr i:not(.sg){font:400 14px var(--tt);letter-spacing:.02em}.holy .sb-t .tr{grid-template-columns:4.300em 32px 1fr}.holy .sb-f input::-webkit-search-cancel-button{filter:sepia(1) hue-rotate(-40deg) saturate(6) brightness(.55)}
.holy .sb-h2 .sg{width:28px;height:28px;margin:0}.holy .sb-h2 button{border:1px solid #b98430;border-radius:3px;background:rgba(255,248,226,.7);font:17px var(--se)}.holy .sb-h2 .on{background:linear-gradient(#f3d583,#d9a93f);color:#4a140c}
.holy .sb-f{top:24px;left:46px;right:46px}.holy.fnd .sb-p{padding-top:150px}.holy .sb-f input{border:0;border-bottom:2px solid #a3221a;border-radius:0;background:rgba(255,250,232,.6);font:italic 20px var(--se)}.holy .sb-f label{font:italic 18px var(--se)}
/* the ribbon */
.holy .sb-rb{width:22px;height:96px;right:44px;background:linear-gradient(90deg,rgba(0,0,0,.25),transparent 18%,rgba(255,200,180,.35) 46%,transparent 70%,rgba(0,0,0,.28)),repeating-linear-gradient(0deg,rgba(0,0,0,.05) 0 1px,transparent 1px 3px),${LE}}
/* the tools */
.holy .sb-r{gap:4px;padding-top:9px;align-items:stretch}
.holy .sb-r button,.holy .sb-r button:not(.ar){border:0;border-radius:3px;background:none;box-shadow:none;color:#e0b85a;font:400 14px/1.1 var(--tt);letter-spacing:.02em;min-height:44px;padding:4px 15px;text-shadow:0 1px 1px rgba(0,0,0,.8),0 -1px 0 rgba(255,240,200,.12);position:relative}
.holy .sb-r .ln{width:25px;height:25px;flex:none;filter:drop-shadow(0 1px 0 rgba(0,0,0,.7))}.holy .sb-r .ar .ln{width:30px;height:30px}
.holy .sb-r button:hover{color:#ffe9ae;background:radial-gradient(ellipse at 50% 50%,rgba(255,200,110,.18),transparent 72%)}
.holy .sb-r .on{color:#fff0c0}.holy .sb-r .on:before{content:"";position:absolute;left:18%;right:18%;bottom:1px;height:2px;background:linear-gradient(90deg,transparent,#f0cd6a 20%,#f0cd6a 80%,transparent)}
.holy .sb-r .sm{display:none}
/* the cover */
#sbk>*{grid-area:1/1}.sb-c{position:relative;box-sizing:border-box;width:min(1240px,100%);height:min(860px,100%);z-index:5;pointer-events:none;perspective:2400px}.sb-c[hidden]{display:none}
.sb-c .cv{position:absolute;inset:0;transform-style:preserve-3d;transform-origin:left center}.two .sb-c .cv{left:50%}
.sb-c .cf,.sb-c .cb{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:3px 9px 9px 3px}
.sb-c .cb:after{content:"";position:absolute;inset:22px;border:44px solid transparent;border-image:url("${SB_ORN.vine}") 60 round}.sb-c .cb{transform:rotateY(180deg);background:linear-gradient(rgba(255,247,222,.5),rgba(240,214,160,.25)),var(--tx-parch) center/420px;box-shadow:inset 0 0 0 12px #5a1a12,inset 0 0 60px rgba(130,80,20,.4)}
.sb-c .cf{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3%;background:linear-gradient(90deg,rgba(0,0,0,.5),rgba(255,180,130,.12) 3%,rgba(0,0,0,.25) 6%,transparent 10%),radial-gradient(ellipse at 45% 35%,rgba(255,180,120,.2),rgba(0,0,0,.42) 90%),var(--lea);box-shadow:0 20px 60px rgba(0,0,0,.7)}
.sb-c .tl{position:absolute;inset:18px 18px 18px 34px;border:2px solid #c9952e;outline:1px solid rgba(217,166,46,.6);outline-offset:-9px;box-shadow:0 1px 0 rgba(0,0,0,.6),inset 0 1px 0 rgba(0,0,0,.6)}.sb-c .tl:before{content:"";position:absolute;inset:14px;background:radial-gradient(circle at 0 0,transparent 26px,#c9952e 27px 28.500px,transparent 29.500px) 0 0/50% 50% no-repeat,radial-gradient(circle at 100% 0,transparent 26px,#c9952e 27px 28.500px,transparent 29.500px) 100% 0/50% 50% no-repeat,radial-gradient(circle at 0 100%,transparent 26px,#c9952e 27px 28.500px,transparent 29.500px) 0 100%/50% 50% no-repeat,radial-gradient(circle at 100% 100%,transparent 26px,#c9952e 27px 28.500px,transparent 29.500px) 100% 100%/50% 50% no-repeat}
.sb-c .em{width:min(62%,340px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#2b0c08 24%,#d9a62e 25% 27%,transparent 28%)}.p-emblem .sb-c .em{background:var(--b-emblem) center/100% no-repeat;border-radius:0;-webkit-mask:radial-gradient(circle,#000 58%,transparent 71%);mask:radial-gradient(circle,#000 58%,transparent 71%)}
.sb-c .ct{text-align:center;padding:0 46px 0 60px}.sb-c .ct b,.sb-c .ct span{display:block;font:400 clamp(34px,5.500vmin,54px)/1.12 var(--tt);color:#e0b04a;background:${G};-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 -1px 0 rgba(0,0,0,.8)) drop-shadow(0 1px 0 rgba(255,220,160,.25))}.sb-c .ct span{font-size:clamp(19px,3vmin,27px);margin-top:10px}
.sb-c .cl{position:absolute;right:-5px;top:24%;width:58px;height:34px;border-radius:4px 0 0 4px;background:${G};box-shadow:inset 0 0 0 1.500px #6b4310,inset 0 0 0 4px rgba(255,240,190,.25),0 2px 5px rgba(0,0,0,.6)}.sb-c .cl+.cl{top:auto;bottom:24%}
.cvr .sb-c .cv{animation:sbcv .95s cubic-bezier(.5,.02,.3,1) .75s both}.cvr .sb-c{animation:sbfd .3s ease-in 1.720s both}.cvr .sb-c .cl{animation:sbcl .28s ease-in .5s both}
.cvr.two .sb-b{animation:sbhalf 1.700s both}.cvr.two .sb-c,.cvr.two .sb-b{--sh:-25%}.cvr.two .sb-c{animation:sbsl .95s cubic-bezier(.5,.02,.3,1) .75s both,sbfd .3s ease-in 1.720s both}
@keyframes sbfd{to{opacity:0}}@keyframes sbcv{0%{transform:rotateY(0)}100%{transform:rotateY(-180deg)}}@keyframes sbcl{to{transform:translateX(70%) scaleX(.2);opacity:0}}@keyframes sbsl{0%{transform:translateX(-25%)}100%{transform:none}}
@keyframes sbhalf{0%,44%{transform:translateX(-25%);clip-path:inset(-20px -20px -20px 50%);animation-timing-function:cubic-bezier(.5,.02,.3,1)}99%{transform:none;clip-path:inset(-20px -20px -20px 50%)}100%{transform:none;clip-path:inset(-20px)}}
@media(max-width:1000px){.holy .sb-t .lf{padding:8px 20px}.holy .sb-r button:not(.ar) .lg{display:none}.holy .sb-r button:not(.ar) .sm{display:inline}}
@media(max-width:620px){.holy .sb-b{padding:13px 13px 6px;background:linear-gradient(160deg,rgba(255,170,110,.14),rgba(0,0,0,.28)),var(--lea);box-shadow:0 0 0 1px #1c0704,inset 0 0 0 2px rgba(20,4,2,.45),inset 0 0 0 3.200px #b98430}
 .holy .sb-k{width:36px;height:36px}.holy .sb-cu{width:22px;height:22px}.holy .sb-p{padding:38px 21px 30px}.holy .sb-ru{inset:8px}.holy .sb-hd{top:15px;left:26px;right:26px;font-size:12.500px}.holy .sb-fo,.holy .sb-fo.l{bottom:14px;left:26px;right:26px;font-size:12px}
 .holy .sb-v{inset:4px}.holy.ttl .sb-v{border-width:36px}.holy .sb-t .lf{padding:0 20px}.holy .sb-t .tt h1{font-size:32px}.holy .sb-t .tt em{font-size:17px}.holy .sg.big{width:168px;height:168px;margin:6px auto 0}
 .holy .sb-t{font-size:18.700px;line-height:1.43}.holy .sb-t h2{font-size:26px}.holy .sb-rb{right:20px;width:18px;height:72px}
 .holy .sb-r{gap:0;padding-top:6px}.holy .sb-r button,.holy .sb-r button:not(.ar){flex:1 1 0;flex-direction:column;justify-content:center;gap:1px;padding:3px 0;min-height:48px;font-size:11px}.holy .sb-r button:not(.ar) .lg{display:none}.holy .sb-r button:not(.ar) .sm{display:block}.holy .sb-r .ln{width:25px;height:25px}.holy .sb-r .ar{flex:0 0 40px;width:40px}.holy .sb-r .ar .ln{width:28px;height:28px}
 .holy .sb-f{left:21px;right:21px;top:17px}.holy.fnd .sb-p{padding-top:134px}.sb-c .tl{inset:14px 14px 14px 26px}}
@media(max-height:520px){.holy .sb-t canvas.dw{width:min(100%,46vh)}.holy .sb-p{padding:30px 40px 24px}.holy .sb-hd{top:12px}.holy .sb-ru{inset:6px}.holy .sb-fo{bottom:10px}.holy.ttl .sb-v{border-width:26px}.holy .sg.big{width:96px;height:96px;margin:2px auto}.holy .sb-t .tt h1{font-size:25px;margin:2px 0}.holy .sb-t .tt em{display:none}.holy.fnd .sb-p{padding-top:120px}.holy .sb-f{top:10px}.holy .sb-r button,.holy .sb-r button:not(.ar){min-height:34px}.holy .sb-t .bm{margin:3px 0 0}.holy .sb-t .bm a{padding:2px 22px 3px;font-size:17px}.holy .sb-t .bm a em{display:none}.holy .k-ch .hd:before,.holy .k-toc .sb-h:before{max-width:236px;margin-bottom:3px}.sb-c .cf{flex-direction:row;gap:0}.sb-c .em{width:auto;height:60%}}`;document.head.append(s)}
