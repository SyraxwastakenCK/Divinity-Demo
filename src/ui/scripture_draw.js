/* scripture_draw.js: the drawings of the Holy Book.
   Every chapter opens with one large drawing in ink and thin washes. They were drawn for this Book alone (tools/scripture: the scenes
   in words, scenes.py; how they are drawn, draw.py; how the paper is taken away, ink.py), and nothing of the world's own pictures is in them.
   Which one a chapter gets follows from what is written in it and from the people it is about: the same facts the small painted
   pictures used (scripture_art.js), which are still there for as long as a drawing cannot be had.
   Memory: every drawing is a file of its own, read when its leaf is opened; only the drawing on the open leaf is ever unpacked, as one canvas. */
const Drawing={
  F:null,st:{},M:null,P:new Map(),K:null,W:1024,H:640,
  file(n){if(!this.F)this.F=new Set(SCR_PICS);return this.F.has(n)?n:undefined},
  has(n){return this.file(n)!==undefined&&this.st[this.file(n)]!==3},
  /* ---------- which drawing ---------- */
  /* the drawings that fit what is told in a chapter, best first where only some do */
  pool(c){const o=Miniature.ctx(c),T=o.T,ds=!!o.ds,end=!!c.end,a=c.k[0],id=o.id,t=id!=null&&Historian.any(id),med=t&&t.era!=null?t.era>=3:Math.max(0,c.at)>YEAR*90,L=(s,n)=>n.split(' ').map(x=>s+'_'+x),
      cold=/tundra|snow|ice|taiga/.test(o.b),B=c.b==='begin'&&/fires/i.test(c.t)?'first':c.b;
    switch(B){
      case'begin':return L('begin','1 2');case'first':return L('first','1 2');
      case'people':
        if(a!=='p')return T('sail|ship|across the sea|shore')?L('out','1 2 3 4'):L('out','1 2 4');
        if(end&&!Folk.tribes.has(id))return ds?['gone_d1','gone_2']:L('gone','1 2 3');
        if(ds)return L('people','d1 d2');
        return[...(cold?['people_3']:[]),...(T('fish|\\bnets?\\b|coast')?['people_6']:[]),...(T('town|streets|barns|sowed|fields')?['people_4']:L('people','1 2 5')),...(cold?[]:['people_2','people_1'])];
      case'crown':
        if(a!=='r')return['many_2','crown_3'];
        if(end)return ds?L('fall','d1 d2').concat('fall_2'):[...L('fall','1 2 5'),...(T('burn|fire|flames')?['fall_3']:[]),...(T('cast out|fled|sent away|laid down the crown')?['fall_4']:[]),...(T('gates|taken|conquer')?['fall_6']:[])];
        if(!med)return['oath_2','people_5'];
        return ds?L('crown','d1 d2 d3'):[...L('crown','1 2 3 6 7'),...(T('castle|palace|built|walls')?['crown_4']:[]),...(this.she(id)?['crown_5']:[])];
      case'sword':{const m=/^w:(\d+)/.exec(c.k),w=m&&Annals.wars.find(q=>q.id===+m[1]),D=w?/desert|oasis/.test(Miniature.bio(w.a,c.at))&&/desert|oasis/.test(Miniature.bio(w.b,c.at)):ds,md=Math.max(0,c.at)>YEAR*90||med,sg=T('\\bwalls?\\b|siege|besieg|\\bgates?\\b|ladders|ram\\b');
        if(D)return[...(sg?['siege_d1']:[]),...L('sword','d1 d2')];
        const z=end?[...(T('weary|laid down their spears|peace')?['after_2']:[]),...(T('went home|came home')?['after_3']:[]),...(T('not get up|graves|dead|died|fell')?L('after','1 4'):[])]:[];
        if(!md)return['sword_5',...z];if(sg)return[...L('siege','1 2 3'),...z];return[...L('sword',end?'1 3':'1 2 3 4'),...z]}
      case'scale':{let k=Scripture.tn[c.k.slice(2)]||'';if(!k)k=T('wings|gold lay|bright as noon|as bright')?'dragon':T('deep water|ships?|\\bsea\\b')?'serpent':T('hill stood|barley|shook the trees')?'giant':T('old trees|axes|\\broots?\\b')?'treant':'';
        if(!/^(dragon|giant|treant|serpent)$/.test(k))return['beast_1'];if(end&&T('died|killed|lay still|did not rise'))return[k+'_dead'];
        if(k==='dragon')return[...(T('came down upon|burn|as bright')?L('dragon','3 4'):L('dragon','1 2')),...(T('carried gold|brought|tribute|gold to it')?['dragon_5']:[])];return L(k,'1 2')}
      case'holy':return/Voice/.test(c.t)?[...L('ship','1 2'),'out_3']:/Stag/.test(c.t)?L('stag','1 2'):/Wolf/.test(c.t)?L('wolf','1 2'):/Eagle/.test(c.t)?['eagle_1']:/Bear/.test(c.t)?['bear_1']:['holy_1'];
      case'sorrow':return/hunger|hungry|famine/i.test(c.t)?L('hunger','1 2'):ds?['plague_d1','plague_2']:T('died|graves|buried|dead')?L('plague','1 2 3'):L('plague','1 2');
      case'chain':return T('lay open|was opened|cut the rings|walked home|nobody.s any more|walked free|came home')?(T('ran|night|fled')?L('free','1 2 3 4'):L('free','1 2 3')):L('chain','1 2 3');
      case'water':if(!/^w:/.test(c.k))return['out_3',...L('ship','1 2')];if(end)return['pirate_end'];return T('black sail|gulls kept away')?L('dark','1 2'):[...L('pirate','1 2 3'),...(T('built|their nest|their house|stilts|fortress')?['pirate_4']:[])];
      case'sign':{if(/^age:/.test(c.k)&&o.age&&this.has('age_'+o.age)&&!/\|/.test(c.k))return['age_'+o.age];
        const s=[...(T('star with long hair|comet')?['comet_1']:[]),...(T('bite was taken out of the sun')?['eclipse_1']:[]),...(T('moon turned red|red moon')?['redmoon_1']:[]),...(T('stars fell')?['stars_1']:[]),...(T('stone fell|fell from the sky|burning stone')?['meteor_1']:[])];return s.length?s:L('days','1 2')}
      case'altar':return[...(ds?['altar_d1']:med?L('altar','1 2'):['altar_4']),...(T('voice|spoke|prophe|preach')?['altar_3']:[])];
      case'oath':return[...(ds?['oath_d1']:med?['oath_1']:['oath_2']),...(T('carts|bread|grain|merchant|market|sacks')?['oath_3']:[])];
      case'wisdom':return[...(ds?['wisdom_d1']:[]),...(T('astronomy|stars|calendar')?['wisdom_2']:[]),...(T('Spear|Axe|Sword|Blade|iron|steel|smith')?['wisdom_3']:[]),...(T('school|taught|teach|mathematics')?['wisdom_4']:[]),...(T('\\bmills?\\b|wheel|engine')?['wisdom_5']:[]),...(T('Idol|Cup|Crown')?['maker_m','maker_f']:[]),'wisdom_1'];
      case'hand':return T('fire|burn')?['bad_4']:T('lightning|smote|bolt')?['bad_1']:T('flood|wave')?['bad_2']:T('quake|earth shook')?['bad_3']:T('rain')?['good_1']:T('healed|rose from|sick')?['good_2']:['good_3'];
      case'many':return L('many','1 2');
      case'name':{if(a!=='n')return['many_1'];const x=c.V.map(v=>v.x).join(' '),wo=/\b(she|her)\b/i.test(x),g=wo?'f':'m',r=[];
        if(T('\\bruled\\b|sat above|first to lead|the chair'))r.push(ds?'ruler_d'+g:med?'ruler_'+g:'chief_'+g);if(T('won the|battle|fought|had a part in the death|stood up to|led .*(host|war)'))r.push(ds&&!wo?'war_d':'war_'+g);
        if(T('journeys?|maps?|unknown country'))r.push('walk_'+g);if(T('preach|voice|believe it'))r.push('preach_'+g);if(T('wrote|worked out|books'))r.push('writer_'+g);if(T('\\bmade [A-Z]|works? of art'))r.push('maker_'+g);if(T('children|child called'))r.push('kin_1');return r.length?r:['grave_1']}}
    return['days_1','days_2']},
  /* what is told has no drawing of its own yet: one that tells nearly the same; where there is none, the small painted picture stays */
  near(c){const o=Miniature.ctx(c),T=o.T,ds=!!o.ds,x=c.V.map(v=>v.x).join(' ');
    switch(c.b){
      case'oath':return ds?['people_d1']:['after_2'];
      case'altar':return ds?['crown_d1']:['holy_1','stag_1'];
      case'sorrow':return ds?['gone_d1','fall_d1']:/hunger|hungry|famine/i.test(c.t)?['hunger_2']:['gone_1','gone_2','age_tears'];
      case'sword':return ds?['sword_d1']:['sword_2','after_1'];
      case'days':return['people_2','age_hope'];
      case'name':return/won the|battle|fought|stood up to|led .*(host|war)/.test(x)?(ds?['sword_d1','fall_d1']:['sword_2','after_2']):/journeys?|maps?|unknown country/.test(x)?(ds?['people_d1']:['out_2','first_2']):/\bruled\b|sat above|first to lead|the chair/.test(x)?(ds?['crown_d1']:Historian.any(o.id)&&Historian.any(o.id).era>=3?['crown_1','crown_2']:['first_2','people_1']):ds?['people_d1','fall_d1']:['gone_2','out_1','first_2']}
    return[]},
  she(id){const t=Folk.tribes.get(id);if(!t)return false;const p=Folk.people&&Folk.people.find?Folk.people.find(p=>p.id===t.chief):null;return!!p&&p.sex==='F'},
  /* one after another through the whole Book: of the drawings that fit, the one not seen for the longest; a second time it is seen as in a mirror */
  plan(M){if(this.M===M&&this.P.size)return;this.M=M;const P=new Map(),at=new Map(),n=new Map();M.forEach((c,i)=>{let L=[];try{L=[...new Set(this.pool(c))].filter(k=>this.has(k));if(!L.length)L=this.near(c).filter(k=>this.has(k)&&(c.end||!/^(fall|gone|after)_/.test(k)))}catch(e){console.warn('Drawing',c.k,e.message)}if(!L.length)return;let h=0;for(const q of c.k)h=Math.imul(h^q.charCodeAt(0),16777619);h>>>=0;
      let b=null,bv=1e9;L.forEach((k,j)=>{const v=(at.has(k)?at.get(k):-1e3)*8+(j+h)%L.length;if(v<bv){bv=v;b=k}});at.set(b,i);const u=n.get(b)||0;n.set(b,u+1);P.set(c.k,[b,u&1])});this.P=P},
  of(c,M){this.plan(M);return this.P.get(c.k)||null},
  /* ---------- on the leaf ---------- */
  html(c,M){const q=this.of(c,M);if(!q)return'';return'<canvas class="dw'+(q[1]?' mi':'')+'" data-d="'+q[0]+'" data-c0="'+BookUI.esc(c.k)+'" width="'+this.W+'" height="'+this.H+'" role="img" aria-label="'+BookUI.esc(c.t)+'"></canvas>'},
  /* one drawing is one file (book/<name>.webp); it is read when its leaf is opened and let go once it is on the leaf */
  load(n){const f=this.file(n);return Promise.resolve(f!==undefined&&this.st[f]!==3)},
  /* the drawing for every empty place on the open leaf; when it cannot be had, the small painted picture */
  fill(root){for(const v of root.querySelectorAll('canvas.dw:not([data-s])')){const n=v.dataset.d,K=this.K;if(K&&K!==v&&K.dataset.d===n&&K.dataset.c0===v.dataset.c0&&K.className===v.className+' on'&&!K.isConnected){v.replaceWith(K);continue}v.dataset.s='1';this.load(n).then(ok=>ok?this.pic(n):null).then(im=>{if(!v.isConnected){return}if(!im)throw 0;this.ink(v,im);v.classList.add('on');v.dataset.s='2';this.K=v}).catch(()=>{if(!v.isConnected)return;const c=Scripture.one().find(c=>c.k===v.dataset.c0),h=c&&Miniature.draw(c);if(h){v.outerHTML=h;BookUI.lay();BookUI.show()}else v.remove()})}},
  async pic(n){const s='book/'+n+'.webp';let u='';const im=l=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error(s));i.src=l});
    try{if(location.protocol==='file:')return await im(s);const r=await fetch(s);if(!r.ok)throw new Error(s+': '+r.status);u=URL.createObjectURL(new Blob([await r.arrayBuffer()],{type:'image/webp'}));return await im(u)}catch(e){if((this.er||(this.er={}))[n])this.st[n]=3;this.er[n]=1;throw e}finally{if(u)URL.revokeObjectURL(u)}},
  /* white becomes nothing and grey becomes thin black: the parchment of the leaf shows through as under real ink */
  ink(v,im){const g=v.getContext('2d',{willReadFrequently:true}),w=v.width,h=v.height;g.drawImage(im,0,0,w,h);im.src='';const D=g.getImageData(0,0,w,h),d=D.data;for(let i=0;i<d.length;i+=4){const r=d[i],q=d[i+1],b=d[i+2],m=r<q?r<b?r:b:q<b?q:b,a=255-m;if(a<4){d[i+3]=0;continue}const k=255/a;d[i]=(r-m)*k;d[i+1]=(q-m)*k;d[i+2]=(b-m)*k;d[i+3]=a}g.putImageData(D,0,0)},
};
{const s=el('style');s.textContent=`.sb canvas.dw,canvas.dw{position:static;inset:auto;cursor:auto;filter:none;display:block;width:min(100%,540px);height:auto;aspect-ratio:8/5;margin:2px auto 4px;opacity:0;transition:opacity .7s ease-out}.dw.on{opacity:1}.dw.mi{transform:scaleX(-1)}@media(max-width:620px){.dw{width:calc(100% + 16px);margin:0 -8px 2px}}@media(max-height:520px){.dw{width:min(100%,300px)}}body.calm .dw{transition:none}@media(prefers-reduced-motion:reduce){.dw{transition:none}}`;document.head.append(s)}
DV.on('worldReset',()=>{Drawing.M=null;Drawing.P.clear();Drawing.K=null});
