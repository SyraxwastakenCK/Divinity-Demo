/* ---- src/ui/art_icons.js ---- */
'use strict';
/* ===== The painted icons of the interface =====
   One hand draws them all: a 48 x 48 board, a warm brown outline, flat colours, one light from the upper left (the shared
   gradient #uis) and few details, so that they read at 18 px and look rich at 44 px. They are SVG symbols, made once and
   used by name:  Art.icon('crown')  ->  '<svg class="ic art"><use href="#ui-crown"/></svg>'.
     brushes   S shape, C circle, E oval, R box, L bare line, O outlined line, H light, K shade, U another icon set in this one
     names     what the HUD, the tools, the powers, the lenses, the events and the almanac ask for (Art.also: other names)
   An icon that is not here falls back to the old line drawing (hud.js ICON, divine_icons.js DIVINE_ICON, LENSES[].icon). */
const Art=(()=>{
  const OL='#3b2212',f=n=>+n.toFixed(2);
  const S=(d,c,w=2.4)=>'<path d="'+d+'" fill="'+c+'" stroke="'+OL+'" stroke-width="'+w+'"/><path d="'+d+'" fill="url(#uis)"/>';
  const cir=(x,y,a,b)=>'M'+f(x-a)+' '+y+'a'+a+' '+b+' 0 1 0 '+f(2*a)+' 0a'+a+' '+b+' 0 1 0 '+f(-2*a)+' 0z';
  const box=(x,y,w,h,r)=>'M'+f(x+r)+' '+y+'h'+f(w-2*r)+'q'+r+' 0 '+r+' '+r+'v'+f(h-2*r)+'q0 '+r+' '+-r+' '+r+'h'+f(2*r-w)+'q'+-r+' 0 '+-r+' '+-r+'v'+f(2*r-h)+'q0 '+-r+' '+r+' '+-r+'z';
  const C=(x,y,r,c,w)=>S(cir(x,y,r,r),c,w),E=(x,y,a,b,c,w)=>S(cir(x,y,a,b),c,w),R=(x,y,w,h,r,c,s)=>S(box(x,y,w,h,r),c,s);
  const L=(d,c,w=2.4)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>',O=(d,c,w=3)=>L(d,OL,w+3.6)+L(d,c,w);
  const H=(d,o=.45)=>'<path d="'+d+'" fill="#fff" opacity="'+o+'"/>',K=(d,o=.2)=>'<path d="'+d+'" fill="#2a1408" opacity="'+o+'"/>',D=(x,y,r,c)=>'<path d="'+cir(x,y,r,r)+'" fill="'+c+'"/>';
  const T=(s,x,y,k,r)=>'<g transform="translate('+x+' '+y+')'+(r?' rotate('+r+' '+f(24*k)+' '+f(24*k)+')':'')+' scale('+k+')">'+s+'</g>';
  /* the paint box */
  const G='#86bf4e',DG='#4f8f3f',B='#62b0e0',DB='#3d7cb4',RD='#dc5238',OR='#f2953c',Y='#ffd657',GO='#f3bb3f',WD='#b3763d',DW='#7d4c26',ST='#b1aa9b',DS='#837c70',IV='#fdf1d3',P='#a273cc',DP='#6e4799',PK='#f3a9ab',SK='#f4c694',SN='#eef7fd',NT='#40558f',SA='#eccb82',EA='#8f5f37',IR='#c9d2d8';
  const I={};
  const poly=(cx,cy,n,a,b,o=-Math.PI/2)=>{let d='';for(let i=0;i<n*2;i++){const r=i%2?b:a,t=o+i*Math.PI/n;d+=(i?'L':'M')+f(cx+Math.cos(t)*r)+' '+f(cy+Math.sin(t)*r)}return d+'z'};
  const rays=(cx,cy,n,a,b,c,w=3)=>{let d='';for(let i=0;i<n;i++){const t=i*2*Math.PI/n-Math.PI/2;d+='M'+f(cx+Math.cos(t)*a)+' '+f(cy+Math.sin(t)*a)+'L'+f(cx+Math.cos(t)*b)+' '+f(cy+Math.sin(t)*b)}return O(d,c,w)};
  /* ---- shapes used again and again ---- */
  const cloud=(y=0,c=SN)=>S('M13 '+(31+y)+'C5 '+(31+y)+' 4 '+(21+y)+' 12 '+(20+y)+'C12 '+(10+y)+' 27 '+(8+y)+' 30 '+(16+y)+'C39 '+(12+y)+' 46 '+(21+y)+' 41 '+(27+y)+'Q39 '+(31+y)+' 35 '+(31+y)+'z',c);
  const drop=(x,y,k,c=B)=>S('M'+x+' '+f(y-8*k)+'C'+f(x+3*k)+' '+f(y-3*k)+' '+f(x+6*k)+' '+f(y)+' '+f(x+6*k)+' '+f(y+3*k)+'A'+f(6*k)+' '+f(6*k)+' 0 0 1 '+f(x-6*k)+' '+f(y+3*k)+'C'+f(x-6*k)+' '+f(y)+' '+f(x-3*k)+' '+f(y-3*k)+' '+x+' '+f(y-8*k)+'z',c,2);
  const bolt=(c=Y)=>S('M28 3L10 27h11l-5 18 22-26H26z',c);
  const flame='M24 45C13 45 7 38 8 29c1-7 7-9 7-18 6 3 9 8 9 13 2-2 3-5 2-9 8 5 15 11 14 20-1 6-7 10-16 10z';
  const fire=S(flame,OR)+'<path d="M24 43c-6 0-9-4-8-9 1-4 5-5 6-10 5 4 9 8 9 13 0 4-3 6-7 6z" fill="'+Y+'"/><path d="M24 42c-3 0-4-2-4-4 0-3 3-4 4-6 2 2 4 4 4 6 0 3-2 4-4 4z" fill="#fff6cf"/>';
  const scroll=S('M11 8h25q5 0 5 5v3h-6v23q0 4-4 4H9q5 0 5-5V13q0-5-3-5z',IV)+S('M11 8q-6 0-6 5v3h9v-3q0-5-3-5z','#e3c88f')+S('M9 43q-5 0-5-4v-2h22v2q0 4 5 4z','#e3c88f');
  const shield=(c)=>S('M24 4c6 4 11 5 17 5 1 17-4 28-17 35C11 37 6 26 7 9c6 0 11-1 17-5z',c)+L('M24 9v30','#fff6',2)+K('M24 4c6 4 11 5 17 5 1 17-4 28-17 35z',.16);
  const sword=(x=0)=>O('M'+(24+x)+' 6v24','#dfe7ec',5)+L('M'+(23+x)+' 7v22','#fff',1.4)+O('M'+(16+x)+' 32h16',GO,3.4)+O('M'+(24+x)+' 34v6',DW,3.6)+C(24+x,43,2.4,GO,2);
  const tree=(x=24,k=1,c=DG,c2=G)=>T(O('M24 33v11',DW,5)+S('M24 3l12 13h-5l9 11h-6l5 8H9l5-8H8l9-11h-5z',c)+H('M24 6l-8 9h4l-8 10h4z',.22),f(x-24*k),f(47-47*k),k);
  const mount=S('M3 42L18 14l7 11 6-8 14 25z',ST)+S('M18 14l-6 11 4 2 3-3 4 4 2-3z',SN,2)+S('M31 17l-4 6 4 3 4-3z',SN,2);
  const person=(x,y,k,c,h=DW)=>T(S('M10 46c0-14 5-20 14-20s14 6 14 20z',c)+C(24,15,9.5,SK)+S('M14.500 15c0-8 5-11 9.500-11s9.500 3 9.500 11c-3-1-5-3-6-5-3 3-8 4-13 5z',h),x,y,k);
  const house=(x,y,k,rf=RD)=>T(R(9,22,30,22,2,IV)+S('M4 24L24 6l20 18-3 3-17-15L7 27z',rf)+S('M20 44V32q4-5 8 0v12z',DW),x,y,k);
  const paw=(c)=>S('M24 24c-8 0-13 7-12 13s7 5 12 5 11 1 12-5-4-13-12-13z',c)+E(9.500,22,4,5.500,c)+E(18,12,4.200,6,c)+E(30,12,4.200,6,c)+E(38.500,22,4,5.500,c);
  const skull=(c=IV)=>S('M24 5C12 5 6 12 6 21c0 6 3 9 6 11v7q0 3 3 3h18q3 0 3-3v-7c3-2 6-5 6-11C42 12 36 5 24 5z',c)+D(16,22,4.800,OL)+D(32,22,4.800,OL)+D(17,21,1.500,'#c96')+D(33,21,1.500,'#c96')+S('M24 27l-3 5h6z',OL,1)+L('M20 37v5M24 37v5M28 37v5',OL,1.8);
  const orb=S('M12 44q12-6 24 0l-3-7H15z',GO)+C(24,22,17,'#b9a4ea')+H('M14 13q5-6 11-6-8 4-10 12z',.7);
  const bubble=S('M24 6C12 6 4 12 4 21c0 5 3 9 7 11l-3 10 11-7c2 .4 3 .4 5 .4 12 0 20-6 20-14.400S36 6 24 6z',IV);
  const globe=C(24,24,19,B)+'<path d="M12 12c5-3 11-1 11 3s-6 4-6 8 5 4 5 8-5 5-8 3c-5-4-8-9-8-13 0-4 2-7 6-9zM30 9c5 1 9 5 11 10-3 3-9 2-10-2-1-3-3-5-1-8zM31 26c5-2 9 0 10 2-2 6-5 9-9 11-3-3-5-10-1-13z" fill="'+G+'" stroke="'+DG+'" stroke-width="1"/>'+L(cir(24,24,19,19),OL,2.4)+H('M10 18Q14 8 24 8q-8 3-11 11z',.5);
  const sun=rays(24,24,8,17,21,GO,3.400)+C(24,24,11.500,Y)+H('M16 21q2-6 8-6-5 2-6 7z',.7);
  const crown=S('M5 14l9 8 10-15 10 15 9-8-4 25H9z',GO)+R(8,35,32,7,2,GO)+C(24,30,3,RD,1.800)+C(14.500,31,2,B,1.600)+C(33.500,31,2,B,1.600)+C(24,7,2.600,Y,1.800)+C(5,14,2.400,Y,1.800)+C(43,14,2.400,Y,1.800);
  const wheat=O('M24 46V14',GO,2.600)+['M24 14c-4-3-4-8 0-12 4 4 4 9 0 12z','M23 22c-6 0-9-4-9-9 6 0 9 4 9 9z','M25 22c6 0 9-4 9-9-6 0-9 4-9 9z','M23 31c-6 0-9-4-9-9 6 0 9 4 9 9z','M25 31c6 0 9-4 9-9-6 0-9 4-9 9z','M23 40c-6 0-9-4-9-9 6 0 9 4 9 9z','M25 40c6 0 9-4 9-9-6 0-9 4-9 9z'].map(d=>S(d,Y,2)).join('');
  const heart=(c=RD)=>S('M24 43C10 34 4 26 5 17c1-9 13-12 19-3 6-9 18-6 19 3 1 9-5 17-19 26z',c)+H('M10 18c0-5 4-7 7-7-4 2-5 5-5 9z',.6);
  const heal='M20 15h8v7h7v8h-7v7h-8v-7h-7v-8h7z';
  const sprout=(y=0)=>O('M24 '+(40+y)+'V'+(22+y),DG,3.400)+S('M24 '+(24+y)+'C13 '+(25+y)+' 8 '+(18+y)+' 7 '+(9+y)+'c10-1 17 5 17 15z',G)+S('M24 '+(27+y)+'c0-9 6-14 17-14 0 9-7 15-17 14z',DG);
  const wavy=(y,c)=>S('M3 '+y+'c4-5 8-5 11-1s7 4 10 0 7-4 10 0 7 3 11-1v'+(45-y)+'q0 2-2 2H5q-2 0-2-2z',c);
  const snowf=O('M24 5v38M7.500 14.500l33 19M7.500 33.500l33-19M19 8l5 5 5-5M19 40l5-5 5 5M9 20l6-2-1-6M39 28l-6 2 1 6M9 28l6 2-1 6M39 20l-6-2 1-6','#bfe4f8',2.800);
  const wolf=(c,eye=Y)=>S('M6 5l10 9h16L42 5l1 17c0 6-6 9-9 13l-5 9H19l-5-9c-3-4-9-7-9-13z',c)+S('M17 31l7-6 7 6-3 10q-4 3-8 0z',IV,2)+S('M20 32h8l-4 4z',OL,1)+D(16,22,2.800,eye)+D(32,22,2.800,eye)+D(16.500,22,1.200,OL)+D(31.500,22,1.200,OL);
  const dragon=(c=RD)=>S('M9 30C5 20 12 8 25 8l-2-6c6 0 9 3 11 7 6 2 9 8 10 14 2 1 2 5-1 6-5 2-9 0-13 3l2 4c-6 0-9-2-11-1-3 3-2 6-1 10H9c-2-6-3-10 0-15z',c)+S('M14 14L3 9c0 6 3 9 8 11z',IV,2)+S('M19 9L12 1c-2 5 0 8 3 11z',IV,2)+D(30,18,3,Y)+D(30.800,18,1.300,OL)+L('M40 24h.1',OL,2.400)+L('M31 31c4 0 8 0 11-2',OL,1.800);
  const bowl=S('M5 24h38c0 11-7 17-14 18H19C12 41 5 35 5 24z',WD)+E(24,24,19,4.600,'#5c3518');
  const temple=S('M5 17L24 5l19 12v3H5z',IV)+R(8,20,6,18,1,IV)+R(21,20,6,18,1,IV)+R(34,20,6,18,1,IV)+R(4,37,40,6,1.500,ST)+C(24,13,2.600,GO,1.600);
  const castle=S('M5 44V13h5v4h4v-4h5v11h10V13h5v4h4v-4h5v31z',ST)+S('M18 44V33q6-8 12 0v11z',DW)+S('M12 13V3l9 3.500-9 3.500',RD,2)+D(11.500,26,1.800,OL)+D(36.500,26,1.800,OL)+K('M34 13h9v31h-9z',.12);
  const helmet=S('M7 30C7 14 14 7 24 7s17 7 17 23l-4 11h-9V28h-8v13h-9z',IR)+S('M21 7c0-5 6-5 6 0v22h-6z',GO,2)+L('M11 27h8M29 27h8',OL,3)+S('M24 6c4-7 14-4 15 6-4-4-9-4-13-1z',RD,2);
  const coin=(x,y)=>E(x,y,11,11,GO)+L(cir(x,y,7,7),'#b57f22',2)+S(poly(x,y,5,4.600,2.200),'#fff0b0',1);
  const chest=S('M5 21C5 11 10 8 16 8h16c6 0 11 3 11 13z',WD)+R(5,20,38,21,3,WD)+O('M13 9v32M35 9v32',GO,2.600)+R(19,17,10,11,2,GO)+D(24,21.500,1.900,OL)+L('M24 22v3',OL,1.800);
  const tomb=S('M10 43V19C10 8 17 5 24 5s14 3 14 14v24z',ST)+O('M24 13v16M18 19h12',IV,2.400)+S('M4 43q3-7 8-5 3-5 8-1 5-4 9 0 4-4 8 0 6-1 7 6z',G);
  const hammer=O('M12 42L30 18',WD,5)+S('M20 9l8-6 16 13-6 9-7-5-5 1z',IR)+H('M22 9l6-4 5 4-5 1z');
  const book=S('M24 12C18 7 10 6 4 8v31c6-2 14-1 20 4 6-5 14-6 20-4V8c-6-2-14-1-20 4z','#8a3b2c')+S('M24 13C18 9 12 8 7 9.500V35c6-1 12 0 17 4z',IV,2)+S('M24 13c6-4 12-5 17-3.500V35c-6-1-12 0-17 4z',IV,2)+L('M11 16c4-.5 7 .5 10 2M11 22c4-.5 7 .5 10 2M27 18c3-1.500 6-2.500 10-2M27 24c3-1.500 6-2.500 10-2','#b08a55',1.800);
  const crow=S('M4 18l9-5C14 6 25 4 29 11c5 8 9 14 16 22-7 1-11 0-14-2-6 4-14 2-17-6-1-3-1-5-1-7z','#4b4a63')+D(18,12.500,2,Y)+S('M4 18l9-5v6z',GO,2)+O('M20 32v10M26 31v11',GO,2);
  const deer=(c,h='#8a5a33')=>O('M17 17C8 15 6 9 7 3M10 10L3 9M31 17c9-2 11-8 10-14M38 10l7-1M14 14c0-4 0-7 2-10M34 14c0-4 0-7-2-10',h,2.600)+S('M14 17c4-3 16-3 20 0l7-1c-1 5-4 6-8 6 0 9-4 13-5 19q-4 5-8 0c-1-6-5-10-5-19-4 0-7-1-8-6z',c)+D(18.500,25,2,OL)+D(29.500,25,2,OL)+S('M20 38q4-3 8 0-1 5-4 5t-4-5z',OL,1);
  const bear=(c)=>C(10,12,6.500,c)+C(38,12,6.500,c)+S('M24 7C11 7 5 16 6 26c1 11 9 17 18 17s17-6 18-17C43 16 37 7 24 7z',c)+E(24,32,9,7.500,SA,2)+S('M20 28h8l-4 4z',OL,1)+D(15.500,22,2.400,OL)+D(32.500,22,2.400,OL)+L('M24 32v3M20 37q4 2 8 0',OL,1.800);
  const eagle=(c)=>S('M8 40C4 22 9 6 24 5c11 0 17 8 17 17l3 7-7 1c-2 6-1 9 3 14-10 2-21 2-32-4z',c)+S('M30 18c7-2 13 2 14 12-4-2-8-1-13 0z',GO)+D(29,16,2.600,Y)+D(29.400,16,1.200,OL)+L('M22 12l10-1',OL,2.200);
  const whale=S('M4 27C5 15 17 11 28 15c7 2 10 8 14 8l3-9c3 4 2 9-1 13-2 9-10 15-22 15C12 42 4 37 4 27z',DB)+S('M5 30c5 4 14 5 24 2-1 6-6 10-12 10C10 41 6 37 5 30z',SN,2)+D(12,25,2,OL)+O('M18 11c0-4-3-6-6-6M18 11c0-4 3-6 6-6','#bfe4f8',2.400);
  const serpent=O('M6 42c10 3 16-1 13-8S6 24 11 16s19-6 20 1',DG,8)+S('M27 9c6-5 15-3 17 4 1 4-3 6-7 6l-8 2c-5-1-6-8-2-12z',G)+D(36,11,1.800,OL)+L('M42 17l5 1M44.500 17.500l2-2',RD,1.800);
  const tentacles=O('M9 44C2 34 12 28 9 20M39 44c7-10-3-16 0-24M18 44c-4-8 2-10 1-16M30 44c4-8-2-10-1-16',DP,5)+S('M24 3C13 3 8 11 10 20c1 7 7 10 14 10s13-3 14-10C40 11 35 3 24 3z',P)+D(18,18,3.600,Y)+D(30,18,3.600,Y)+D(18,18,1.500,OL)+D(30,18,1.500,OL);
  const giant=S('M8 46c-3-14 2-24 16-24s19 10 16 24z',ST)+S('M13 20C11 8 16 3 24 3s13 5 11 17q-11 6-22 0z',ST)+D(19,13,2.200,Y)+D(29,13,2.200,Y)+L('M15 9l7 1M33 9l-7 1',OL,2.200)+S('M9 25c4-4 9-3 11 0-5 2-9 2-11 0zM28 25c4-3 8-3 11 1-4 2-8 1-11-1z',G,1.800)+L('M20 32l4 5-2 5',OL,1.800);
  const treant=O('M18 30l-7 15M30 30l7 15M12 25L4 17M36 25l8-8',DW,4)+S('M14 22h20l-1 20H15z',WD)+C(14,14,9,DG)+C(34,14,9,DG)+C(24,10,9.500,G)+D(20,28,2.200,Y)+D(28,28,2.200,Y)+L('M20 35q4 3 8 0',OL,2.200);
  const imp=S('M24 9C12 9 6 17 7 27s8 15 17 15 16-5 17-15S36 9 24 9z',P)+S('M12 15L6 3c7 1 11 4 13 8zM36 15l6-12c-7 1-11 4-13 8z',P)+C(17,24,4.500,'#fff',2)+C(31,24,4.500,'#fff',2)+D(18,25,2.200,OL)+D(30,25,2.200,OL)+L('M18 34q6 4 12 0',OL,2.200)+S('M20 35l1.500 4 1.500-4z',"#fff",1.200);
  const wind=(c)=>O('M4 17h24c7 0 7-10 0-10-4 0-5 3-4 5M4 26h33c8 0 7 12 0 11-4 0-5-3-4-6M4 35h16c6 0 5 9 0 8',c,3.400);
  const hourglass=S('M12 8h24c0 9-9 11-9 16s9 7 9 16H12c0-9 9-11 9-16s-9-7-9-16z',SN)+'<path d="M16 13h16c-1 5-6 7-8 10-2-3-7-5-8-10zM14 39c1-6 7-6 10-11 3 5 9 5 10 11z" fill="'+GO+'"/>'+R(8,3,32,6,2,WD)+R(8,39,32,6,2,WD);
  const horn=S('M5 14c10 3 17 1 25-7l12 13c-7 9-12 13-22 13-7 0-14-8-15-19z',SA)+S('M30 7c5-4 9-3 12 1s4 9 0 12z',GO)+O('M11 31q-4 8 4 12',RD,2.400);
  const bird=S('M4 22C10 10 18 14 22 22 26 12 36 8 45 14c-8 1-12 5-14 12-3 10-10 14-17 12 4-3 5-6 4-10C14 22 9 20 4 22z',SN);
  const ship=S('M5 31h38l-6 12H12z',WD)+O('M24 31V5',DW,2.600)+S('M22 9C12 13 8 20 8 28h14z',IV)+S('M27 7c9 5 13 12 13 21H27z',RD)+L('M2 44c4-3 7-3 11 0s7 3 11 0 7-3 11 0 7 2 11 0',DB,2.800);
  const cart=S('M6 16h30l-3 16H10z',WD)+C(16,20,3.500,GO,1.800)+C(23,17,4,RD,1.800)+C(29,20,3.500,G,1.800)+S('M5 21h32l-2 11H9z',WD)+C(14,37,6.500,DW)+C(31,37,6.500,DW)+D(14,37,2,GO)+D(31,37,2,GO)+O('M36 23l9-3',WD,2.400);
  const lute=0;
  const mask=S('M5 9c12 4 26 4 38 0 1 17-5 33-19 35C10 42 4 26 5 9z',GO)+S('M11 20q6-5 10 1-6 4-10-1zM37 20q-6-5-10 1 6 4 10-1z',OL,1)+S('M14 30q10 5 20 0-3 9-10 9t-10-9z',RD,2);
  const bandage=0;
  const compass=C(24,24,20,GO)+C(24,24,15,IV,2)+S('M31 15l-4 12-7 6 4-12z',RD,1.800)+S('M20 33l4-6 3 0z',"#fff",1)+D(24,24,1.900,OL)+L('M24 11v2M24 35v2M11 24h2M35 24h2',OL,2);
  const gem=S('M13 7h22l9 12-20 24L4 19z',B)+L('M4 19h40M13 7l5 12 6 24 6-24 5-12M18 19l6-12 6 12','#fff9',1.800)+H('M13 7h8l-4 12H4z',.35)+L('M13 7h22l9 12-20 24L4 19z',OL,2.400);
  const candle=S('M17 22h14v19H17z',IV)+S('M17 22q3 6 6 1 3 5 8-1v-2H17z',"#fff",1.800)+E(24,41.500,14,4,GO)+S('M24 3c4 5 6 7 6 10a6 6 0 0 1-12 0c0-3 2-5 6-10z',OR,2)+D(24,13,2.600,"#fff3b8");
  const key=O('M20 24L41 40M33 34l5-5M38 38l4-4',GO,3.600)+C(14,17,10,GO)+C(14,17,4.200,IV,2);
  const quill=S('M44 3C26 4 13 16 12 33l4 2C32 33 43 21 44 3z',SN)+L('M40 7C28 14 19 24 15 36',DS,2)+O('M15 34L8 45',DW,2.400);
  const bulb=rays(24,20,8,17,20,Y,2.200)+S('M18 32c0-5-6-7-6-14a12 12 0 0 1 24 0c0 7-6 9-6 14z',Y)+R(17,32,14,9,2.500,DS)+H('M15 18q1-7 8-8-5 3-5 9z',.7);
  const plague=S('M12 5h20c7 4 9 12 5 19l-9 4L6 44c-1-8 3-14 8-18C8 20 7 11 12 5z','#6b5a49')+C(26,17,6,'#d9f0ea',2.200)+D(27,18,2.200,'#5a8f86')+L('M14 26l-6 14',OL,1.600);
  const virus=O(Array.from({length:8},(_,i)=>{const t=i*Math.PI/4;return'M'+f(24+Math.cos(t)*11)+' '+f(24+Math.sin(t)*11)+'L'+f(24+Math.cos(t)*18)+' '+f(24+Math.sin(t)*18)}).join(''),'#7aa83a',3)+Array.from({length:8},(_,i)=>{const t=i*Math.PI/4;return C(f(24+Math.cos(t)*19),f(24+Math.sin(t)*19),2.400,'#a5cf4e',1.800)}).join('')+C(24,24,12.500,'#a5cf4e')+D(19,21,2.200,'#5c8426')+D(28,20,2.800,'#5c8426')+D(25,30,2.200,'#5c8426');
  const rat=S('M4 33c3-11 13-17 23-15 9 1 14 6 16 13 1 6-4 9-10 9H14c-7 0-11-2-10-7z','#8d8078')+C(27,17,5.500,PK,2)+D(36,28,1.900,OL)+C(44,32,1.800,PK,1.400)+O('M6 36C-1 33 2 24 8 22',PK,2);
  const tornado=O('M6 8h36M10 16h27M15 24h20M19 32h12M22 40h5','#b9c3cc',5)+L('M8 7h20M12 15h14M17 23h9','#fff9',1.800);
  const orbHand=S('M13 45l-2-14C8 26 4 23 7 20c3-2 6 1 8 4V11c0-5 6-5 6 0V7c0-5 6-5 6 0v3c0-5 6-5 6 0v5c0-4 6-4 6 0v17c0 6-3 9-4 13z',SK)+L('M21 11v11M27 10v12M33 14v9','#c98f5c',1.800);
  /* ---- tabs ---- */
  I.Creation=globe;I.Terrain=mount+S('M2 42q8-6 15-2 7-5 14 0 8-4 15 2v2H2z',G,2);I.Nature=tree(16,.78)+tree(32,1,'#5a9b45');I.Life=paw(WD);I.Civilizations=castle;
  I['Divine Powers']=rays(24,17,10,18,22,Y,2.200)+T(orbHand,5,8,.82);I['World Events']=S('M30 4l14 14c2 12-6 24-18 25C12 44 3 34 5 22 7 11 17 3 30 4z',OR)+'<path d="M9 5l8 11M3 14l8 6M20 2l3 7" stroke="'+Y+'" stroke-width="3"/>'+C(24,25,12,DS)+D(20,22,2.600,'#5f594f')+D(28,28,3,'#5f594f')+D(27,20,1.500,'#5f594f');
  I['World Laws']=O('M24 6v34M8 12h32',GO,3)+S('M2 28h16q-2 8-8 8t-8-8z',GO)+S('M30 28h16q-2 8-8 8t-8-8z',GO)+L('M10 13L3 28M10 13l7 15M38 13l-7 15M38 13l7 15',OL,1.800)+C(24,6,3,Y,2)+R(14,39,20,5,2,GO);
  /* ---- clock, weather, seasons ---- */
  I.pause=R(10,8,10,32,3,IV)+R(28,8,10,32,3,IV);I.play=S('M12 7q0-4 4-2l24 16q3 3 0 6L16 43q-4 2-4-2z',G);I.fast=S('M4 9q0-3 3-1l17 14V9q0-3 3-1l18 14q2 2 0 4L27 40q-3 2-3-1V26L7 40q-3 2-3-1z',GO);
  I.sun=sun;I.moon=S('M31 5A20 20 0 1 0 44 31C28 35 20 20 31 5z','#ffe9a8')+D(19,20,2,'#e4c270')+D(17,31,2.800,'#e4c270')+S(poly(38,12,4,5,1.800),Y,1.600);I.cloud=cloud(3);
  I.rain=drop(14,38,.75)+drop(25,41,.75)+drop(35,37,.75)+cloud(-3,'#c5d3de');I.snow=[[13,37],[24,42],[35,37]].map(q=>C(q[0],q[1],3.200,'#fff',2)).join('')+cloud(-3,SN);I.storm=T(bolt(),13,20,.58)+cloud(-3,'#8794a8');I.fog=cloud(-6,'#dfe5e6')+O('M7 31h30M12 38h31M6 45h24','#dfe5e6',3);
  I.wind=wind(SN);I.tornado=tornado;I.rainbow=[[20,RD],[16,OR],[12,Y],[8,G],[4.500,B]].map(([r,c],i)=>(i?'':L('M'+(24-r)+' 34a'+r+' '+r+' 0 0 1 '+2*r+' 0',OL,8.500))+L('M'+(24-r)+' 34a'+r+' '+r+' 0 0 1 '+2*r+' 0',c,4.600)).join('')+T(cloud(),-3,16,.5)+T(cloud(),27,16,.5);
  I.spring=I.blossom=[0,1,2,3,4].map(i=>{const t=i*Math.PI*.4-Math.PI/2;return C(f(24+Math.cos(t)*11),f(24+Math.sin(t)*11),8,PK,2.200)}).join('')+C(24,24,5.500,Y,2);I.summer=sun;I.autumn=O('M24 46V26',DW,2.800)+S('M24 3l5 9 8-3-1 8 9 3-7 7 1 7-10-1-5 5-5-5-10 1 1-7-7-7 9-3-1-8 8 3z',OR)+L('M24 14v22M24 28l-9-7M24 28l9-7','#b2541d',1.800);I.winter=snowf;
  I.thermo=S('M19 8a5 5 0 0 1 10 0v20a10 10 0 1 1-10 0z',SN)+D(24,36,6,RD)+L('M24 34V15',RD,4)+L('M33 10h5M33 17h5M33 24h5',OL,2.200);I.hourglass=hourglass;
  /* ---- the HUD's own ---- */
  I.people=person(-3,9,.72,DB,'#3a2616')+person(17,9,.72,G,'#8a4b22')+person(6,13,.76,RD);I.person=person(0,0,1,DB);I.flag=O('M10 45V5',DW,3.400)+S('M12 6c9-4 15 4 28 0-4 7-4 10 0 16-13 5-19-4-28 0z',RD)+C(10,4.500,3,GO,2);
  I.book=book;
  /* the Holy Book: a red cover, gilded, with the sun on it; a bell for what was told */
  I.holybook=S('M11 3h27q4 0 4 4v34q0 4-4 4H12q-6 0-6-6V9q0-6 5-6z','#8f2d2a')+S('M7 39q0-4 5-4h30v6q0 3-3 3H12q-5 0-5-5z',IV,2)+L('M13 39.500h28','#c9a566',1.800)+[0,1,2,3,4,5,6,7].map(i=>{const t=i*Math.PI/4;return L('M'+f(25+Math.cos(t)*8.500)+' '+f(19+Math.sin(t)*8.500)+'L'+f(25+Math.cos(t)*12.500)+' '+f(19+Math.sin(t)*12.500),Y,2.600)}).join('')+C(25,19,6,Y,2)+L('M12 4v30',GO,2.400);
  I.bell=C(24,40,4.500,GO)+S('M24 5c10 0 12 8 12 16 0 7 2 10 6 15H6c4-5 6-8 6-15 0-8 2-16 12-16z',Y)+L('M8 36h32','#b2741d',2.600)+D(24,5,3,OL);I.chart=R(4,5,40,37,4,IV)+R(10,25,7,12,1,G,2)+R(20.500,18,7,19,1,GO,2)+R(31,11,7,26,1,RD,2);I.star=S(poly(24,25,5,20,8.600),Y)+H('M24 7l-4 12-12 1 7 2z',.4);I.alert=S('M20 7q4-6 8 0l17 30q2 6-4 6H7q-6 0-4-6z',GO)+O('M24 17v11','#fff',3)+C(24,35.500,2.200,'#fff',1.800);
  I.leaf=S('M6 42C2 20 16 5 43 5c1 26-13 40-32 34z',G)+L('M7 44C13 30 22 20 34 13M17 31l-1-9M23 25l0-8M20 29l10 1',DG,2.200);I.map=S('M4 10l13-5 14 5 13-5v33l-13 5-14-5-13 5z',IV)+K('M17 5l14 5v33l-14-5z',.12)+'<path d="M8 17c5-4 7 2 9 5s-3 9-9 8zM34 15c4-2 8 1 7 5s-6 3-7 0z" fill="'+G+'"/>'+L('M12 34c6-6 10 2 15-5l8-3',RD,2.200,1)+L('M33 28l5 5M38 28l-5 5',RD,2.400)+L('M4 10l13-5 14 5 13-5v33l-13 5-14-5-13 5z',OL,2.400);
  I.help=C(24,24,20,B)+O('M18 18c0-9 14-8 13 0 0 5-6 5-7 11','#fff',3.400)+C(24,36.500,1.900,'#fff',1.800);I.eye=S('M3 24C12 9 36 9 45 24 36 39 12 39 3 24z','#fff')+C(24,24,9,B,2)+D(24,24,4.200,OL)+D(21,21,2,'#fff');
  I.down=S('M6 16h36L24 38z',GO);I.up=S('M6 34h36L24 12z',GO);I.close=O('M12 12l24 24M36 12L12 36',RD,6);I.lock=O('M15 22v-6a9 9 0 0 1 18 0v6',IR,3.600)+R(8,21,32,23,4,GO)+D(24,30,3,OL)+L('M24 31v6',OL,3);I.hand=orbHand;
  I.lens=O('M30 30l13 13',DW,5.500)+C(20,20,15.500,GO)+C(20,20,11,'#cfeaf5',2)+H('M12 18q1-7 8-8-5 3-5 9z',.9);I.compass=compass;I.gear=S(poly(24,24,8,20,15),IR)+C(24,24,7,DS);I.menu=O('M9 13h30M9 24h30M9 35h30',IV,4.500);
  /* ---- things ---- */
  I.skull=skull();I.paw=paw(WD);I.scale=I['World Laws'];I.bolt=bolt();I.flame=fire;I.heart=heart();I.crown=crown;I.temple=temple;I.castle=castle;I.shield=shield(DB);I.helmet=helmet;I.house=house(0,0,1);I.village=house(-2,14,.66,OR)+house(18,12,.7,DB)+house(8,2,.62,RD);I.scroll=scroll+L('M19 16h10M19 22h11M19 28h9',WD,2);
  I.swords=T(sword(),0,0,1,45)+T(sword(),0,0,1,-45);I.sword=T(sword(),0,0,1,40);I.fang=S('M10 5q14 7 28 0c2 12-3 26-14 39C13 31 8 17 10 5z',IV)+S('M9 4q15 8 30 0l1 7q-16 7-32 0z','#c8574a');I.quake=S('M3 30l10-4 6 5 9-6 8 4 9-2v17H3z',EA)+S('M3 30l10-4 6 5 9-6 8 4 9-2-1-5-9 1-8-4-8 5-7-4-9 3z',G)+S('M22 24l5 7-6 4 5 9h4l-3-9 6-5-5-6z',OL,1)+L('M10 17l4-6M36 17l-4-6M24 14V6',OR,3);
  I.crack=I.quake;I.meteor=S('M6 4l24 14c9 5 14 11 12 18s-11 11-19 6S9 27 6 4z',OR)+'<path d="M9 8l18 13c8 5 10 9 8 14s-10 5-14 1S12 24 9 8z" fill="'+Y+'"/>'+C(30,32,10.500,DS)+D(27,29,2.200,'#5f594f')+D(34,34,2.600,'#5f594f');
  I.volcano=S('M3 43l13-24h16l13 24z',EA)+S('M16 19h16l3 6c-3 5-5-1-7 4s-4 7-6 1-5 1-9-5z',OR)+'<path d="M19 21h10l-2 4q-3 4-5 0z" fill="'+Y+'"/>'+C(18,10,5.500,'#9b948c')+C(30,9,6,'#9b948c')+C(24,6,5.500,'#bbb4aa')+K('M32 19l13 24h-9l-6-14z',.18);
  I.chain=T(O('M13 9h6a8 8 0 0 1 0 16h-6a8 8 0 0 1 0-16z',IR,4.200)+O('M29 23h6a8 8 0 0 1 0 16h-6a8 8 0 0 1 0-16z',IR,4.200)+O('M19 19l10 10',GO,5),0,0,1,0);I.chain_broken=O('M22 9h-9a8 8 0 0 0 0 16h5',IR,4.200)+O('M26 39h9a8 8 0 0 0 0-16h-5',IR,4.200)+O('M29 6l-3 7M37 10l-6 5M11 42l5-7M20 43l1-6',Y,3);
  I.horn_=I.horn=horn;I.ruin=S('M5 43V20l5-4 4 5 4-2v24z',ST)+S('M30 43V12l6 3 3-4 5 6v26z',ST)+S('M16 43l4-7 8 1 4 6z',DS)+S('M20 36c-1-8 7-6 5-14 6 4 7 9 4 14z',OR,2)+L('M34 24h6M9 29h5',DS,2);I.bowl=bowl+L('M17 15c-3-4 2-5 0-9M25 15c-3-4 2-5 0-9M33 15c-3-4 2-5 0-9','#fff8',2.400);I.famine=bowl+S('M15 22l3-6 6 2 7-4 4 7z',IV,2)+O('M13 11l22 4','#fff',3)+C(11,11,3,"#fff",2)+C(37,15,3,"#fff",2);
  I.plague=plague;I.mug=O('M33 18h6q5 0 5 6v4q0 7-7 7h-4',WD,3.600)+R(8,14,26,30,4,WD)+L('M15 20v18M21 20v18M27 20v18','#7d4c26',2)+S('M6 16c-2-7 5-9 8-6 2-6 12-6 14 0 5-2 9 3 7 7q-3 4-7 1-4 5-8 1-4 4-8 0-4 2-6-3z','#fff');
  I.coin=coin(17,30)+coin(31,20);I.chest=chest;I.gem=gem;I.key=key;I.mask=mask;I.crow=crow;I.quill=quill;I.bulb=bulb;I.candle=candle;I.tomb=tomb;I.hammer=hammer;I.anvil=S('M4 16h34q6 0 8 4-4 6-12 6l-3 8h6v8H11v-8h6l2-8C10 26 5 22 4 16z','#6f7780')+H('M6 17h32l4 2H8z',.4)+S(poly(26,8,4,7,2.600),Y,1.600);I.wheat=wheat;I.ship=ship;I.wave=ship;I.cart=cart;I.bread=S('M4 27C2 14 16 9 27 9s20 6 18 16c-1 9-5 13-12 13H14c-6 0-9-4-10-11z','#dd9a4c')+L('M15 15l5 8M24 13l5 8M33 15l4 7','#fbe2b0',3);
  I.baby=C(24,17,11,SK)+S('M8 44c-2-13 5-20 16-20s18 7 16 20z',SN)+L('M20 10q4-5 6 0',DW,2.400)+D(20,18,1.600,OL)+D(28,18,1.600,OL)+L('M21 22q3 2 6 0',OL,1.800)+S('M10 32q14 8 28 0l1 6q-15 8-30 0z',B,2);I.family=person(-2,2,.8,DB,'#3a2616')+person(12,2,.8,PK,'#a5602b')+person(11,21,.54,G);I.love=heart('#ec6f79');I.tent=S('M3 42L24 8l21 34z',SA)+S('M24 18l9 24H15z',DW)+O('M20 3l4 7 4-7',WD,2.400)+K('M24 8l21 34H33z',.15);
  I.bubble=bubble+D(15,21,2.600,WD)+D(24,21,2.600,WD)+D(33,21,2.600,WD);I.torch=O('M24 24v20',DW,5)+T(fire,10,-1,.58)+R(17,24,14,6,2,IR,2);I.bird=bird;I.bow=O('M12 4c24 6 24 34 0 40',WD,3.600)+L('M12 4v40','#fff',1.800)+O('M4 24h36',IV,2.200)+S('M36 18l9 6-9 6z',IR,2);I.tower=S('M12 45l2-26h20l2 26z',ST)+S('M9 19V8h6v4h6V8h6v4h6V8h6v11z',ST)+S('M20 45v-9q4-5 8 0v9z',DW,2)+R(21,23,6,7,2.500,OL,1);
  I.deer=deer('#c98d52');I.fish=S('M4 24C10 12 24 11 33 21l11-8v22l-11-8C24 37 10 36 4 24z',B)+D(13,22,2,OL)+L('M21 17q4 7 0 14','#fff8',2);I.crystal=orb;I.moonphase=I.moon;I.whale=whale;I.dragon=dragon();I.serpent=serpent;I.rat=rat;I.pick=O('M14 42L32 14',WD,4.500)+S('M12 14C20 4 36 4 45 20c-9-6-18-9-33-6z',IR);
  I.eclipse=rays(24,24,10,18,22,OR,2.600)+C(24,24,14,GO)+C(28,22,12,'#33294d');I.comet=S('M3 45L26 14c6-7 16-5 18 2s-3 14-10 13z',B)+S(poly(34,15,5,10,4.500),Y,2);I.dusk=0;I.balance=I.scale;I.quiet=I.moon;I.save=I.chest;
  /* ---- the hand's tools ---- */
  I.raise=S('M3 43q10-15 21-15t21 15z',G)+S('M3 43q10-8 21-8t21 8z',EA)+S('M24 3l11 13h-6v10H19V16h-6z',GO);I.lower=S('M3 25h12q3 13 9 13t9-13h12v18H3z',EA)+S('M3 25h12q1 5 2 7H3zM45 25H33q-1 5-2 7h14z',G,2)+S('M24 28L13 15h6V5h10v10h6z',GO);I.smooth=S('M3 34q12-8 22-3t20-2v14H3z',EA)+S('M3 34q12-8 22-3t20-2v5q-10 6-20 2t-22 4z',G,2)+O('M10 12L30 23',WD,4)+S('M27 17l14 7-3 7-16-8z',IR,2);
  I.forest=tree(12,.72)+tree(36,.72)+tree(24,.95,'#5a9b45');I.grass=S('M4 44C8 32 8 22 5 14c7 7 9 13 10 19 0-10 1-19 7-28 2 10 1 18 0 28 4-9 8-15 16-19-6 9-8 18-6 25 3-5 6-7 11-8-5 5-6 9-7 13z',G);I.desert=S('M2 43c8-12 16-15 23-9 6-8 14-7 21 9z',SA)+O('M22 37V15M22 28c-8 0-8-3-8-9M22 24c8 0 9-3 9-8','#5f9a4a',5.500)+C(38,10,5.500,Y,2);I.frost=snowf;
  I.release=S('M4 41c2-9 10-14 20-14s18 5 20 14z',G)+T(paw(WD),7,0,.7);I.remove=T(paw('#c9b9a4'),0,0,.95)+O('M9 9l30 30',RD,5);I.humans=person(-1,3,.86,RD)+O('M38 7v16M30 15h16',G,4.500);I.smite=person(-3,4,.86,'#a99c8b')+T(bolt(),18,2,.62);I.plan=S('M4 10q3-4 6 0v27q-3-4-6 0z','#4a7fb0')+R(7,9,37,29,2,'#5c97c8')+L('M16 32V22l9-7 9 7v10zM22 32v-6h6v6',"#fff",2.200);
  /* ---- powers: life and creation ---- */
  I.heal=heart()+S(heal,'#fff',2);I.heal_area=C(24,24,20,'#bfe7a4')+L(cir(24,24,16,16),'#fff',2)+T(I.heal,8,8,.68);I.regrow=S('M4 44q4-9 20-9t20 9z',EA)+sprout(-3);I.enrich=S('M4 26h40v18H4z',EA)+D(12,37,2,'#d9b27c')+D(24,34,1.800,'#d9b27c')+D(34,38,2.200,'#d9b27c')+T(sprout(0),12,2,.52)+T(sprout(0),-2,6,.45)+T(sprout(0),27,6,.45);I.herds=T(deer('#c98d52'),-1,0,.72)+T(deer('#e0ab70'),16,14,.68);I.green=T(tree(24,1),0,0,.9)+S(poly(38,10,4,8,2.800),Y,1.600);
  I.clear=T(sun,-1,-1,.86)+T(cloud(),20,24,.54);I.call_dragon=dragon();I.call_giant=giant;I.call_serpent=serpent;I.call_treant=treant;I.my_creature=imp;I.fam_praise=T(imp,0,6,.82)+T(heart('#ec6f79'),27,0,.44);I.fam_scold=T(imp,0,6,.82)+T(bolt(),27,-1,.5);I.fam_lead=T(imp,0,6,.82)+T(S('M4 24h22v-10l18 16-18 16V36H4z',GO,3.400),27,-3,.46);I.choose_one=person(4,11,.8,IV)+L(cir(23,8,9,3),OL,5.600)+L(cir(23,8,9,3),Y,3);
  I.legend_white_stag=deer('#fbf6ea','#d9c9a4');I.legend_ember_eagle=eagle('#d9642f');I.legend_night_wolf=wolf('#4d5277');I.legend_old_bear=bear('#8c5b36');
  /* destruction */
  I.lightning=bolt();I.fire=fire;I.rupture=S('M3 44V24l12-3 3 8-4 5 4 10z',EA)+S('M45 44V22l-13-2-4 8 5 6-3 10z',EA)+S('M18 44l-4-10 4-6 6 6 5-6 4 6-3 10z',OR)+'<path d="M20 44l2-7 3 3 3-3 1 7z" fill="'+Y+'"/>'+S('M3 24l12-3 1-4H3zM45 22l-13-2-1-4 14 1z',G,2);I.flood=T(house(0,0,1),10,0,.6)+wavy(28,B)+L('M8 36c4-4 7-4 10 0s7 4 10 0 6-3 9 0','#fff9',2.400);
  I.drought=C(24,13,9,OR)+S('M2 27q22-6 44 0v17H2z',SA)+L('M12 26l4 7-5 5 2 6M24 24l-3 8 6 5-2 7M36 26l-3 6 5 5-1 7',EA,2.400);I.cold=C(24,24,20,DB)+T(snowf,5.500,5.500,.77);I.kraken=tentacles;I.god_tornado=tornado;I.god_hail=cloud(-4,'#9fb0c3')+[[12,37],[23,41],[34,36]].map(q=>S(poly(q[0],q[1],3,5,4),SN,2)).join('');I.god_sand=wind(SA);
  I.god_slide=S('M4 44L30 6l5 5v10l-9 5 1 9-10 9z',EA)+C(33,33,6.500,ST)+C(41,41,4.500,DS)+C(22,41,3.600,ST,2);I.god_wave=S('M3 44C3 22 14 6 30 6c9 0 15 6 14 13-3-4-9-5-12-1-4 5 0 13 12 14v12z',B)+S('M30 6c9 0 15 6 14 13-3-4-9-5-12-1-3-2-7-8-2-12z','#fff',2)+L('M10 40c1-14 7-23 15-26','#fff9',2.400);
  /* miracles */
  I.light=S('M17 3h14l8 40q-15 5-30 0z','#fff3b0',2)+C(24,30,6.500,'#fff')+rays(24,30,8,10,13.500,Y,2);I.fertility=I.baby;I.water=I.spring_=drop(24,20,1.900)+H('M17 22q0-5 4-9-2 5-1 9z',.6)+L('M6 41c5-4 8-4 12 0s8 4 12 0 7-3 11 0',B,3);I.harvest=wheat;I.ward=shield(GO)+S(poly(24,22,5,9.500,4.200),IV,2);I.cleanse=drop(20,24,2)+S(poly(38,12,4,8,2.600),"#fff",1.800)+S(poly(37,34,4,5.500,2),"#fff",1.600);
  I.renewal=O('M39 18A17 17 0 0 0 9 20M9 30a17 17 0 0 0 30-2',G,4.500)+S('M45 8v14H31z',G)+S('M3 40V26h14z',G)+T(heart(),15,15,.38);I.shield_=shield(DB)+S(heal,'#fff',2);I.lay_rest=tomb+L(cir(24,3.500,8,2.600),Y,2.600);I.god_plenty=S('M4 10c2 17 10 30 28 31 6 0 11-3 11-8 0-6-6-9-13-9C18 23 11 18 4 10z',WD)+C(33,20,5.500,RD,2)+C(41,25,4.800,GO,2)+C(25,18,4.500,G,2)+C(35,29,5,P,2)+L('M12 23l5-3M17 31l6-5','#7d4c26',2.200);I.god_rainbow=I.rainbow;I.god_whale=whale;
  /* curses */
  I.plague_curse=virus;I.blight=O('M24 45V20',"#7a6a3a",3.200)+S('M24 22C22 10 32 6 38 9c-2 9-7 13-14 13z','#9a8a4a')+S('M23 32C13 32 8 27 6 20c9-1 16 3 17 12z','#7a6a3a')+D(31,14,2,OL)+D(14,25,1.800,OL)+S('M8 44q16-6 32 0z',EA);I.barren=S('M24 4c11 0 17 14 17 24a17 16 0 0 1-34 0C7 18 13 4 24 4z',IV)+L('M8 27l7 5 5-6 6 7 5-6 5 5 4-3',OL,2.600);I.dread=S('M7 45V21C7 9 14 3 24 3s17 6 17 18v24l-6-5-5 5-6-5-6 5-5-5z','#e9e6f7')+D(17,20,3.400,OL)+D(31,20,3.400,OL)+E(24,30,3.400,4.600,OL,1);
  I.wither=S('M6 43C3 21 15 7 41 6c1 24-12 36-30 33z','#b59a55')+L('M7 45C13 31 22 21 33 14M17 32l-1-9M24 25V16','#7c6430',2.200)+K('M26 15a4 4 0 1 0 .1 0zM19 33a3 3 0 1 0 .1 0z',.5);I.drive=T(paw(WD),11,11,.55)+S('M24 1l7 8H17zM24 47l7-8H17zM1 24l8-7v14zM47 24l-8-7v14z',RD);I.misfortune=S('M17 5h14l-2 6c7 3 11 8 11 16a16 16 0 0 1-32 0c0-8 4-13 11-16z','#c96f45')+L('M22 13l-4 9 7 4-5 8 3 8',OL,3);
  I.doom=skull()+S('M8 3l9 11h-6L17 25M40 3',Y,1);I.doom=T(skull('#d9cfe6'),0,7,.86)+rays(20.500,24,1,0,0,Y,1)+T(bolt(RD),26,0,.5);I.raise_dead=S('M3 44q4-8 21-8t21 8z',EA)+S('M20 38V22l-6-9 3-2 5 6V6h3v10h2V5h3v11l2-7 3 1-2 14-3 6v8z',IV);I.blood_curse=T(drop(24,24,2.300,'#b8262b'),0,2,.9)+S('M12 6l4 9 4-9zM28 6l4 9 4-9z',"#fff",2);I.wolf_curse=C(24,20,17,'#ffe9a8')+T(wolf('#5d5148',RD),8,14,.68);I.god_acid=drop(14,38,.75,'#a5cf4e')+drop(25,41,.75,'#a5cf4e')+drop(35,37,.75,'#a5cf4e')+cloud(-3,'#8f9a5b');I.god_rats=rat;
  /* presence */
  I.sign=S('M18 5h12l4 34H14z',ST)+S('M20 14h8l-4 6zM19 25h10l-5 7z',B,1.600)+S('M6 44q18-8 36 0z',G)+rays(24,6,1,0,0,Y,1);I.inspire=bulb;I.dream=I.moon+T(cloud(),13,22,.68);I.turn_age=hourglass;
  const ball=(s)=>orb+T(s,12.500,10.500,.48);I.proph_doom=ball(skull());I.proph_plenty=ball(wheat);I.proph_victory=ball(I.swords);I.proph_child=ball(I.baby);const say=(s)=>bubble+T(s,11.500,8,.52);I.whisper_war=say(I.swords);I.whisper_far=say(ship);I.whisper_just=say(I.scale);
  const law=(s)=>scroll+T(s,13.500,11,.46);Object.assign(I,{edict_rations:law(I.bread),edict_levy:law(helmet),edict_curfew:law(I.moon),edict_festival:law(I.mug),edict_gates:law(castle),edict_closed:law(I.lock),edict_woods:law(tree()),edict_game:law(I.deer),edict_rest:law(candle),edict_toil:law(hammer),edict_alms:law(I.coin),edict_bounty:law(wolf('#8a7f76'))});
  I.cat_life=I.leaf;I.cat_ruin=I.volcano;I.cat_miracle=rays(24,24,8,16,21,Y,3)+S(poly(24,24,4,16,6),'#fff3b0');I.cat_curse=skull('#d9cfe6');I.cat_presence=I.eye;
  const also={shield_power:'shield_',animals:'Life',tribes:'flag',year:'book',almanac:'chart',settlements:'village',wars:'swords',food:'bread',known:'bulb',sick:'plague',trees:'Nature',scripture:'holybook',notices:'bell',energy:'Divine Powers',events:'World Events'};
  const made=new Set();let sheet=null;
  return{I,also,
    has(k){return!!(I[k]||I[also[k]])},
    /* the drawings go into the page when they are first asked for */
    use(k){if(!I[k])k=also[k];if(!I[k])return null;if(!made.has(k)){made.add(k);if(!sheet){const d=document.createElement('div');d.id='uiart';d.setAttribute('aria-hidden','true');d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';d.innerHTML='<svg width="0" height="0"><defs><linearGradient id="uis" x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a1405" stop-opacity=".34"/></linearGradient></defs></svg>';document.body.prepend(d);sheet=d}
      const b=document.createElement('div');b.innerHTML='<svg width="0" height="0"><symbol id="ui-'+k.replace(/\W/g,'_')+'" viewBox="0 0 48 48"><g stroke-linejoin="round" stroke-linecap="round" fill="none">'+I[k]+'</g></symbol></svg>';sheet.append(b.firstChild)}return'#ui-'+k.replace(/\W/g,'_')},
    icon(k,cls){const u=this.use(k);return u?'<svg class="ic art'+(cls?' '+cls:'')+'" viewBox="0 0 48 48" aria-hidden="true"><use href="'+u+'"/></svg>':''}};
})();

;
