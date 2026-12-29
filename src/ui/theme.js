/* ---- src/ui/theme.js ---- */
'use strict';
/* ===== What the look of the interface does (docs/UI.md) =====
   The drawings are in ui/art_icons.js, the materials and the rules in ui/theme_art.css and ui/theme.css. Here is what moves:
     tooltips   every [title] in the page, and a full card for each divine power, in the game's own style; on a phone: hold
     numbers    the counts at the top run to their new value, and nod when a people grows or shrinks
     sections   each heading of a panel gets its picture and can be folded; what was folded is remembered in the browser
     inks       colours chosen for a dark ground are deepened where they stand on parchment, until they can be read
     great      sparks for the great moments among the notices
   Nothing here touches the simulation, and all of it rests while nobody looks (body.calm: less motion). */
const Look={
  calm(){return typeof Settings!=='undefined'&&!!Settings.v.calm},
  /* ---------- pictures for names ---------- */
  TOOL:{hand:'eye',raise:'raise',lower:'lower',smooth:'smooth',volcano:'volcano',forest:'forest',grass:'grass',desert:'desert',frost:'frost',release:'release',remove:'remove',humans:'humans',smite:'smite',plan:'plan'},
  LAW:{clouds:'cloud',ambient:'bird',dn:'moon',seas:'autumn',eco:'paw',weather:'rain',events:'World Events',off:'wave',dark:'skull',titans:'dragon',offer:'candle',wages:'hourglass',story:'quill',autosave:'chest'},
  LENS:{temp:'thermo',rain:'rain',soil:'regrow',farm:'wheat',folk:'people',faith:'temple',game:'deer',fear:'legend_night_wolf',strat:'tower',danger:'alert',politics:'crown',religion:'candle',culture:'mask',tongue:'bubble',trade:'cart',riches:'gem',arms:'swords',sick:'plague',known:'compass',life:'heart',dread:'dread'},
  PAGE:{world:'Creation',atlas:'map',watched:'eye',peoples:'people',society:'family',towns:'village',notable:'crown',culture:'mask',treasures:'gem',legends:'dragon',economy:'coin',trade:'cart',relations:'bubble',war:'swords',rule:'castle',knowledge:'bulb',nature:'deer',laws:'scale',life:'paw',story:'quill',chronicle:'scroll',book:'book'},
  SET:{graphics:'eye',audio:'horn',time:'hourglass',controls:'compass',access:'hand'},
  MENU:{'Return to the world':'play','Save this world':'chest','Load a world':'book','Laws of nature':'scale',Settings:'gear','Title screen':'castle',Continue:'play','New world':'Creation','World histories':'scroll','How to play':'help'},
  HIST:{time:'hourglass',firsts:'star',tree:'bulb',realms:'crown',faith:'temple',lang:'bubble',divine:'Divine Powers',memory:'scroll',events:'World Events'},
  /* what a heading or a notice is about, by its words: the first line that fits */
  WORDS:[[/dragon/,'dragon'],[/giant|colossus|stone one/,'call_giant'],[/serpent|sea monster|snake/,'serpent'],[/treant|walking tree|tree that/,'call_treant'],[/kraken/,'kraken'],[/whale/,'whale'],[/vampire|blood/,'blood_curse'],[/werewol|wolf|wolves/,'legend_night_wolf'],[/risen|undead|walking dead|ghost|haunt/,'dread'],[/dark tower|tower/,'tower'],
    [/volcan|erupt|mountain rumbles|lava|smokes/,'volcano'],[/tsunami|great wave/,'god_wave'],[/flood|river leaves|waters rise/,'flood'],[/drought|dries|dry year/,'drought'],[/earthquake|quake|ground shook|tremor/,'quake'],[/landslide|slide/,'god_slide'],[/meteor|impact|star fell|falling star/,'meteor'],[/comet/,'comet'],[/eclipse/,'eclipse'],[/tornado|whirl/,'tornado'],[/hail/,'god_hail'],[/sandstorm|dust/,'god_sand'],[/blizzard|snow|cold|frost|winter|ice/,'frost'],[/storm|lightning|thunder/,'storm'],[/acid/,'god_acid'],[/rainbow/,'rainbow'],[/wildfire|fire|burn/,'fire'],[/locust|rats|vermin/,'rat'],[/land dies|desert spreads|wither|blight/,'wither'],[/heat/,'sun'],
    [/plague|sick|epidemic|fever|disease|health/,'plague'],[/famine|hunger|starv/,'famine'],[/died out|extinct/,'skull'],[/wild|animal|herd|species|creature/,'paw'],
    [/a prayer|pray/,'candle'],[/language|tongue|speech|words/,'bubble'],[/faith|holy|spirit|god|sacred|temple|worship|belie|religio|prophet|pilgrim|schism/,'temple'],[/war|battle|army|armies|military|soldier|siege|raid|enem/,'swords'],[/defence|wall|guard/,'shield'],[/knowledge|discover|learn|invent|known|techn|science/,'bulb'],[/chief|rule|govern|statecraft|politic|king|queen|throne|crown|realm|empire|power/,'crown'],[/law|justice/,'scale'],
    [/econom|trade|market|wealth|coin|riches|treasur|tax/,'coin'],[/ship|sea|boat|harbour|fleet|voyage/,'ship'],[/town|settlement|village|city|building|house|works/,'village'],[/a new tribe|tribe is born|people is born/,'tent'],[/divides|split|leave/,'flag'],[/is lost|fall|ruin|collapse/,'ruin'],[/histor|chronicle|before|memory|story/,'book'],[/lately|now/,'horn'],[/birth|child/,'baby'],[/death|died|grave/,'tomb'],[/famil|house of|love|kin/,'family'],[/festival|life here|life in|society|culture|song/,'mug'],[/people|peoples|tribe|who /,'people'],
    [/climate|weather|warm|nature|season/,'thermo'],[/plant|wood|forest|tree/,'Nature'],[/food|harvest|farm/,'wheat'],[/metal|ore|craft|tool/,'anvil'],[/name and shape|world|land|map/,'Creation'],[/time|keys|year|age/,'hourglass'],[/panel|control/,'compass'],[/legend|dark/,'skull'],[/first/,'star']],
  word(t,or){t=String(t).toLowerCase();for(const[r,k]of this.WORDS)if(r.test(t))return k;return or||'scroll'},
  img(k,cls){return Art.icon(k,cls)},
  /* a tool, an ability: picture above, name below */
  tile(k,name,on,cls){const b=el('button','tile'+(on?' on':'')+(cls?' '+cls:''),Art.icon(k)+'<span></span>');b.lastChild.textContent=name;return b},

  /* ---------- numbers that run ---------- */
  runs:new Set(),raf:0,
  num(e,v,nod){const s=String(v);if(e._to===s)return;const to=/^\d+$/.test(s)?+s:null,from=e._now;e._to=s;if(to==null||from==null||this.calm()||from===to){e._now=to;e.textContent=s;this.runs.delete(e);return}
    e._a=from;e._b=to;e._t=performance.now();this.runs.add(e);if(nod&&e._t-(e._n||0)>2500){e._n=e._t;e.classList.remove('up','dn');void e.offsetWidth;e.classList.add(to>from?'up':'dn')}
    if(!this.raf)this.raf=requestAnimationFrame(t=>this.run(t))},
  run(){const t=performance.now();for(const e of this.runs){const k=Math.min(1,(t-e._t)/420),q=1-(1-k)*(1-k);e._now=Math.round(e._a+(e._b-e._a)*q);e.textContent=e._now;if(k>=1||!e.isConnected)this.runs.delete(e)}this.raf=this.runs.size?requestAnimationFrame(t=>this.run(t)):0},

  /* ---------- sections: a picture, and a fold ---------- */
  shut:new Set(),
  key(t){return t.replace(/[\d(].*$/,'').trim().toLowerCase().slice(0,40)},
  heads(root){for(const h of root.querySelectorAll('.sec,.alb h3,.mks h3,#help h3,.sth')){if(h.dataset.l)continue;h.dataset.l=1;const t=h.textContent;if(!h.querySelector('svg.art'))h.insertAdjacentHTML('afterbegin',Art.icon(this.word(t)));
      if(!h.classList.contains('sec')||!h.closest('.panel')||h.querySelector('button,a'))continue;const k=this.key(t);h.classList.add('fo');h.tabIndex=0;h.setAttribute('role','button');h.dataset.f=k;this.fold(h,this.shut.has(k))}},
  fold(h,on){h.classList.toggle('shut',on);h.setAttribute('aria-expanded',on?'false':'true');for(let n=h.nextElementSibling;n&&!n.classList.contains('sec')&&!(n.classList.contains('row')&&!n.nextElementSibling);n=n.nextElementSibling)n.classList.toggle('folded',on)},
  flip(h){const k=h.dataset.f,on=!this.shut.has(k);on?this.shut.add(k):this.shut.delete(k);this.fold(h,on);try{localStorage.setItem('divinity.folds',JSON.stringify([...this.shut]))}catch(e){}},

  /* ---------- inks for parchment ---------- */
  inkOf:new Map(),
  deep(c){let v=this.inkOf.get(c);if(v)return v;const m=c.match(/[\d.]+/g);if(!m||m.length<3)return c;let q=m.slice(0,3).map(Number);const L=a=>{const f=a.map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*f[0]+.7152*f[1]+.0722*f[2]},P=L([240,226,192]);
    for(let i=0;i<24&&(P+.05)/(L(q)+.05)<4.6;i++)q=q.map(x=>x*.92);v='rgb('+q.map(Math.round).join(',')+')';this.inkOf.set(c,v);return v},
  inks(root){for(const e of root.querySelectorAll('[style*="color:"]')){const c=e.style.color;if(!c||e._ink===c||e.closest('.alr'))continue;if(/^#|^rgb/.test(c)){const d=this.deep(c);e.style.color=d;e._ink=e.style.color}}},
  dress(root){this.heads(root);this.inks(root)},
  watch(n){if(!n||n._w)return;n._w=1;const f=()=>{o.disconnect();try{this.dress(n)}finally{o.observe(n,{childList:true,subtree:true})}},o=new MutationObserver(f);f()},

  /* ---------- tooltips ---------- */
  tipE:null,tipT:0,
  tipInit(){const d=this.tipD=el('div','','<div></div>');d.id='uitip';d.setAttribute('role','tooltip');document.body.append(d);
    const take=e=>{const n=e.target.closest&&e.target.closest('[title],[data-tt]');if(n&&n.title){n.dataset.tt=n.title;if(!n.getAttribute('aria-label')&&!n.textContent.trim())n.setAttribute('aria-label',n.title);n.removeAttribute('title')}return n&&n.dataset.tt?n:null};
    document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const n=take(e);if(n===this.tipE&&n&&n.isConnected)return;clearTimeout(this.tipT);if(!n){this.tipOff();return}const now=d.classList.contains('on');this.tipE=n;this.tipT=setTimeout(()=>this.tipOn(n),now?60:320)});
    document.addEventListener('pointerdown',e=>{clearTimeout(this.tipT);this.tipOff();if(e.pointerType==='touch'){const n=take(e);if(n)this.tipT=setTimeout(()=>this.tipOn(n),480)}},true);
    for(const k of['pointerup','pointercancel','wheel','keydown'])document.addEventListener(k,()=>{clearTimeout(this.tipT);if(k==='pointerup')setTimeout(()=>this.tipOff(),d.classList.contains('on')&&matchMedia('(pointer:coarse)').matches?1600:0);else this.tipOff()},{capture:true,passive:true});
    document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches(':focus-visible')){const n=take(e);if(n){this.tipE=n;clearTimeout(this.tipT);this.tipT=setTimeout(()=>this.tipOn(n),500)}}})},
  tipOff(){this.tipE=null;if(this.tipD)this.tipD.classList.remove('on')},
  esc:s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])),
  tipHTML(n){const E=this.esc;if(n.dataset.pow){const d=DIVINE_POWERS[n.dataset.pow];if(d){const o={r:brush,intensity:DivineUI.int[d.id]==null?d.intensity[2]:DivineUI.int[d.id]},cost=Divine.cost(d,o),cd=Divine.cooldown(d.id),cl_=typeof d.cool==='function'?d.cool(o):d.cool;
        return'<div class="th">'+(Art.icon(d.id)||divIcon(d.id,d.cat))+'<div><b>'+E(d.name)+'</b><small>'+E(DIVINE_CATS.find(c=>c.id===d.cat).name)+'</small></div></div>'+E(d.desc)+'<div class="tf"><span'+(cost>Divine.energy?' class="no"':'')+'>'+cost+' energy</span><span>rests '+Divine.span(cl_*DAY)+'</span>'+(cd>0?'<span class="no">ready in '+Divine.span(cd)+'</span>':'')+'</div>'}}
    const t=n.dataset.tt,ic=n.dataset.ti,m=/^(.{2,34}?)\s*(?: - |: )(.+)$/.exec(t),key=s=>E(s).replace(/\((\w|\?|Space|Esc)\)/,'<kbd>$1</kbd>');const a=m?m[1]:t.length<40?t:'',b=m?m[2]:a?'':t;return(ic?'<div class="th">'+Art.icon(ic):'')+(a?'<b>'+key(a)+'</b>':'')+(ic?'</div>':'')+(b?key(b.charAt(0).toUpperCase()+b.slice(1)):'')},
  tipOn(n){if(!n.isConnected)return;const d=this.tipD,b=n.getBoundingClientRect();if(!b.width)return;d.firstChild.innerHTML=this.tipHTML(n);const w=d.offsetWidth,h=d.offsetHeight,up=b.top>h+14&&(b.top>innerHeight*.45||b.bottom+h+14>innerHeight);d.style.left=Math.round(Math.max(6,Math.min(innerWidth-w-6,b.left+b.width/2-w/2)))+'px';d.style.top=Math.round(up?b.top-h-9:Math.min(innerHeight-h-6,b.bottom+9))+'px';d.classList.add('on')},

  /* ---------- the great moments ---------- */
  sparks(e){if(this.calm())return;const s=el('div','spk');for(let i=0;i<12;i++){const q=el('i');q.style.setProperty('--a',i*30+Math.random()*16+'deg');q.style.setProperty('--d',52+Math.random()*40+'px');q.style.animationDelay=.2+Math.random()*.25+'s';s.append(q)}e.append(s);setTimeout(()=>s.remove(),1900)},

  init(){try{for(const k of JSON.parse(localStorage.getItem('divinity.folds')||'[]'))this.shut.add(k)}catch(e){}this.tipInit();
    for(const s of['#ani','#hum','#eco','#trb','#hist','#alm','#help','#menu','#pn','#ava'])this.watch($(s));
    document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('.sec.fo');if(h&&!e.target.closest('a,button'))this.flip(h)});document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.sec.fo')){e.preventDefault();e.stopPropagation();this.flip(e.target)}},true);
    /* the globe over the loading words */
    const g=getComputedStyle(document.documentElement);const s=el('style');s.textContent='#load::before{content:"";width:96px;height:96px;animation:bob 1.6s ease-in-out infinite;background:center/contain no-repeat url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="uis" x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a1405" stop-opacity=".34"/></linearGradient></defs>'+Art.I.Creation+'</svg>')+'")}';document.head.append(s)},
};

;
