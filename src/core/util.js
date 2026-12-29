/* ---- src/core/util.js ---- */
'use strict';
/* Small shared helpers. Loaded first. */
const $=s=>document.querySelector(s);
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;       // clamp
const sm=t=>t*t*(3-2*t);                    // smoothstep curve (t in 0..1)
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};

;
