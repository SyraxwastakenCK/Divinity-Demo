/* ---- src/render/puppet.js ---- */
'use strict';
/* ===== People that move at their joints =====
   The people of the northern ages were drawn as one picture each. tools/puppet/ cut every one of them into thighs and shins, trunk, head, upper and lower arms, and what
   the hands hold (dist/assets_27.js, content/puppet_rig.js); here they are put together again, sixty times a second, in whatever posture the moment asks for:
     steps     the foot that stands keeps to the ground really covered, the other is lifted and brought forward; hip, knee and ankle follow from it (two bones),
               the arms swing against the legs, the trunk leans and rises, the head stays level. Robes sway over stepping shoes, capes trail
     blows     by what is held: sword, axe and mace, two-handed weapons, spears, halberds, bows, crossbows, javelins, bare hands. The arm is drawn back while the next blow
               is waited for (p.cool), strikes at the moment the simulation strikes (p.lunge), follows through and comes back on guard
     work      the same in time with the work itself (the pulses of p.lunge): felling, digging, hammering, reaching down
     the rest  breathing and shifting weight, talking with the hands, sitting down to eat, kneeling to gather, tend or pray, warming the hands, flinching
   One posture passes into the next. Nothing is painted beforehand: every part is laid straight on the screen. Without the file the older drawing (SoftPeople) is used. */
const Puppet={
  R:typeof PUPPET_RIG!=='undefined'?PUPPET_RIG:{},st:0,M:new WeakMap(),n:0,nt:-1,TOP:typeof LEAN!=='undefined'&&LEAN?170:420,
  on(){if(this.st===2)return true;if(this.st===0){this.st=1;if(window.TREE_ASSETS&&TREE_ASSETS.pu_soldier_m)this.st=2;else if(typeof dvLoad==='function')dvLoad(27).then(ok=>{this.st=ok&&TREE_ASSETS.pu_soldier_m?2:3},()=>{this.st=3})}return this.st===2},
  ok(spr){return!!this.R[spr]&&this.on()},
  /* the numbers of a posture. Lengths in pixels of the picture, + is ahead; arms as the direction of the upper arm and forearm in degrees (0 hangs down, 90 points ahead, 180 up) */
  N:27,bx:0,by:1,lean:2,head:3,lx:4,ly:5,lr:6,rx:7,ry:8,rr:9,U:10,F:11,I:12,V:13,G:14,J:15,grip:16,hx:17,hy:18,pull:19,take:20,vis:21,turn:22,sway:23,two:24,low:25,plant:26,
  fight:{fight:1,attack:1,defend:1,brawl:1,bout:1,pirspar:1,drill:1,sortie:1,ring:1,hunt:1,slay:1},
  sit:{eat:1,story:1,listen:1,pireat:1,pirsit:1,pirinn:1,nursed:1,nobsit:1,slrest:1,rest:1,held:1,trapped:1},
  crouch:{gather:1,butcher:1,tend:1,heal:1,dig:1,digClay:1,forage:1,pots:1,snare:1,milk:1,slaughter:1,care:1,nurse:1,assist:1,collect:1,drink:1,fetchWater:1,pan:1,cook:1,reeds:1,scavenge:1,fletch:1,warm:1},
  kneel:{pray:1,prayalone:1,kneel:1,mourn:1,grieve:1,offer:1},
  talk:{chat:1,teach:1,lead:1,sell:1,trade:1,market:1,lesson:1,lecture:1,whisper:1,tryst:1,deal:1,pirdeal:1,sldeal:1,plead:1,arrest:1,journey:1,suit:1},
  creep:{sneak:1,hide:1,lurk:1,burgle:1,breakin:1,poach:1,rob:1},
  /* what the figure is like when nothing moves it */
  base(R){if(R.B)return R.B;const D=57.29578,dir=(ax,ay,bx,by)=>Math.atan2(ax-bx,by-ay)*D,B=new Float32Array(this.N),X=R.m||'a',Y=X==='a'?'b':'a',o=(k,u,f)=>{const q=R[k];if(q){B[u]=dir(q[0],q[1],q[2],q[3]);B[f]=dir(q[2],q[3],q[4],q[5])}else{B[u]=8;B[f]=12}};
    o(X,this.U,this.F);o(Y,this.V,this.G);let t=R.t===undefined?B[this.F]+60:R.t;if(t<-75)t+=360;R.t0=t;B[this.I]=t;B[this.vis]=1;B[this.two]=1;R.X=X;R.Y=Y;R.has=(R[X]?1:0)+(R[Y]?2:0);
    const len=(k,i)=>{const q=R[k];return Math.max(4,Math.hypot(q[i+2]-q[i],q[i+3]-q[i+1]))};for(const k of['a','b','l','r'])if(R[k]){const q=R[k]=R[k].slice();if(k==='l'||k==='r'){q[1]-=9}R[k+'L']=[len(k,0),len(k,2)]}
    {const it=R.p[X+'i'],q=R[X];R.lt=it&&q?it[5]+it[3]-q[5]:0;   /* a staff, or a sword, that reaches to the ground: how long below the hand */
      R.pl=it&&q&&!this.twoh(R)&&R.k!=='bow'&&R.k!=='draw'&&R.k!=='over'&&R.k!=='none'&&it[5]+it[3]>R.h*.8?1:0;R.st=R.pl&&(R.k==='staff'||R.k==='pole'||R.k==='thrust')&&it[5]+it[3]>R.h*.9?1:0}
    R.cx=R.l?(R.l[0]+R.r[0])/2:R.n[0];R.near=!R.l||R.r[5]>=R.l[5]?'r':'l';return R.B=B},
  /* two bones from s to the wanted end: the directions of both (degrees). way: which side the joint in the middle goes to (+1 behind, -1 ahead) */
  ik(sx,sy,ex,ey,A,C,way){const D=57.29578,dx=ex-sx,dy=ey-sy;let d=Math.hypot(dx,dy);d=Math.max(Math.abs(A-C)+.5,Math.min(A+C-.05,d));const m=Math.atan2(-dx,dy),a=Math.acos(Math.max(-1,Math.min(1,(A*A+d*d-C*C)/(2*A*d)))),u=m-way*a,kx=-Math.sin(u)*A,ky=Math.cos(u)*A,l=Math.hypot(dx,dy)||1,tx=dx/l*d,ty=dy/l*d;return[u*D,Math.atan2(-(tx-kx),ty-ky)*D]},
  /* how far one goes in two steps, in heights: a long robe allows only short, quick ones */
  stride(R,run){return R.l?(run?.925:.408):run?.463:.31},
  foot(u,duty){u=((u%1)+1)%1;if(u<duty)return[1-2*u/duty,0,0];const q=(u-duty)/(1-duty),e=q*q*(3-2*q);return[-1+2*e,Math.sin(Math.PI*Math.pow(q,.8)),q]},
  /* ---- postures. P is filled in from the still figure ---- */
  steps(P,R,u,run,p,E){const s=this,sn=Math.sin(6.2832*u),kid=p.age<14?1.08:1,A=(run?37:24.5)*kid,duty=run?.4:.6,old=p.age>62?.8:1,robe=!R.l,legs=(k,x,y,r,v)=>{const[f,h,q]=s.foot(v,duty),a=robe?A*(run?.38:.66):A*old;P[x]=f*a;P[y]=robe?h*(run?9:5):h*(run?(q<.55?30:24):10*old);
        P[r]=h>0?(q<.6?-(run?62:26)*Math.sin(Math.PI*Math.min(1,q/.6)*.5+(q>.3?(q-.3)*1.5:0))*h:(run?6:13)*(q-.6)/.4):f>.7?13*(f-.7)/.3:f<-.45?-(run?30:20)*(-f-.45)/.55:0};
    legs('l',s.lx,s.ly,s.lr,u);legs('r',s.rx,s.ry,s.rr,u+.5);
    P[s.by]=run?-7*Math.max(0,Math.cos(12.566*(u-.2-.25)))+3.5:-1.7*Math.cos(12.566*(u-.3))+1.2;P[s.bx]=run?2:.8;P[s.lean]=(run?.17:.035)+(p.carry>0?.05:0)+(old<1?.05:0)+Math.cos(12.566*u)*(run?.02:.01);P[s.turn]=Math.cos(6.2832*u)*(run?1:.6);P[s.sway]=(run?1:.45);
    /* the arms against the legs: the viewer's left arm goes with the right leg */
    const c=Math.cos(6.2832*u),arm=(k,U,F,free)=>{const q=k==='a'?-c:c,w=free*(run?46:24)*(robe?.7:1);P[U]+=q*w+(run?4*free:0);P[F]+=q*w*.8+(run?free*62:free*10*(1+q))};
    const X=R.X,Y=R.Y,K=R.k,held=K==='over'||K==='two'||K==='xbow'||K==='draw';
    if(R.has&1){const f=held?.0:K==='staff'||K==='pole'||K==='thrust'?.28:K==='throw'?.12:K==='none'?(R.i?.3:.9):.55;arm(X,s.U,s.F,R.st&&!run?.1:f)}if(R.has&2)arm(Y,s.V,s.G,held&&K!=='over'?0:R.sh?.28:K==='bow'?.45:R.p[Y+'i']?.45:.95);
    if(R.st&&!run){/* the staff is set down with the far leg, stays where it stands and is taken along again */const[f,h]=s.foot(u+(X==='a'?.5:0),duty);P[s.I]+=57.3*Math.asin(Math.max(-.6,Math.min(.6,f*A*old/Math.max(40,R.lt))));P[s.F]+=7*h}
    else if(R.i&&(K==='staff'||K==='pole'||K==='thrust')){if(K==='thrust'&&R.t0<120)P[s.I]+=run?86-R.t0+c*5:c*4;else P[s.I]+=run?(X==='b'?10:-24):c*(X==='a'?4:-4)-3}else if(R.i&&!held&&K!=='throw')P[s.I]+=(P[s.F]-R.B[s.F])*.85;
    P[s.J]=K==='bow'?(P[s.G]-R.B[s.G])*.6:R.sh?(P[s.G]-R.B[s.G])*.25:-sn*(run?14:7);
    if(K==='two'||K==='xbow'){P[s.hy]+=Math.sin(12.566*u)*1.2;P[s.hx]+=c*2.2;P[s.I]+=c*2.5+(run?7:0)}
    if(s.creep[p.state]){P[s.by]+=11;P[s.lean]+=.2}},
  still(P,R,p,E){const s=this,ph=(p.ph||0)*2.3+(p.id||0)%7,b=Math.sin(vt*1.75+ph),w=Math.sin(vt*.42+ph*1.7),w2=w*Math.abs(w);P[s.by]=-.7*b;P[s.low]=.55*b;P[s.bx]=w2*1.9;P[s.lean]=w2*.012;P[s.head]=-w2*.02;P[s.U]+=b*1.1+w*1.3;P[s.F]+=b*1.6;P[s.V]+=-b*1.2+w*1.2;P[s.G]+=-b*1.5;P[s.J]=w*2;P[s.plant]=R.st;if(R.k==='draw')this.lower(P,R);
    /* now and then a look round */
    const g=(vt*.11+ph*.37)%1;if(g<.2)P[s.turn]=Math.sin(g/.2*Math.PI)*(((vt*.11+ph*.37)|0)%2?1:-1)*1.3},
  /* the archer who is drawn aiming lets the bow down between shots */
  lower(P,R){const s=this;P[s.U]=22;P[s.F]=34;P[s.I]=R.t0-42;P[s.V]=2;P[s.G]=20},
  blend(P,A,B,u){for(let i=0;i<this.N;i++)P[i]=A[i]+(B[i]-A[i])*u},
  /* key postures of a blow: G on guard, W drawn back, S as it lands, F followed through. Directions of upper arm, forearm, weapon; lean; body; front and back foot; how low; the other arm; both hands on the shaft */
  K:{slash:{G:[24,78,125,.06,5,8,-7,4,28,72,0],W:[128,212,255,-.13,-3,6,-8,3,46,84,0],S:[84,76,64,.2,9,19,-10,7,8,58,0],F:[36,18,-6,.27,11,20,-11,9,-14,40,0]},
     stab:{G:[24,78,125,.06,5,8,-7,4,28,72,0],W:[-14,84,96,-.09,-3,6,-8,4,52,80,0],S:[84,90,91,.23,11,22,-11,8,-6,40,0],F:[66,92,94,.17,8,20,-11,7,6,50,0]},
     hammer:{G:[24,86,130,.06,4,8,-7,4,28,72,0],W:[122,200,236,-.12,-3,6,-8,3,46,84,0],S:[70,62,58,.2,8,18,-10,7,8,58,0],F:[52,42,30,.25,9,19,-10,9,0,50,0]},
     thrust:{G:[-12,72,102,.07,3,9,-8,5,30,70,1],W:[-55,66,96,-.09,-5,8,-9,5,40,74,1],S:[80,88,91,.24,12,24,-12,8,18,60,1],F:[52,90,94,.17,9,22,-12,7,26,64,1]},
     pole:{G:[14,92,150,.05,3,9,-8,4,34,80,1],W:[138,196,228,-.14,-4,7,-9,3,60,120,1],S:[84,74,70,.24,10,22,-11,8,40,66,1],F:[48,40,34,.31,11,22,-11,11,20,44,1]},
     jab:{G:[10,84,168,.05,3,8,-7,4,34,80,1],W:[-24,84,204,-.08,-4,6,-8,4,44,96,1],S:[72,88,106,.2,10,20,-11,7,24,62,1],F:[54,82,88,.2,9,19,-11,8,22,58,1]},
     poleb:{G:[-6,58,112,0,2,8,-7,4,20,60,0],W:[-46,34,104,-.1,-4,6,-8,3,34,84,0],S:[44,78,94,.18,9,19,-10,7,-8,20,0],F:[26,66,92,.2,9,19,-10,8,-4,26,0]},
     hammerb:{G:[-16,74,130,.06,4,8,-7,4,28,72,0],W:[236,186,236,-.1,-3,6,-8,3,46,84,0],S:[70,62,58,.2,8,18,-10,7,8,58,0],F:[52,42,30,.25,9,19,-10,9,0,50,0]},
     punch:{G:[34,128,0,.07,3,8,-7,4,30,122,0],W:[-46,96,0,-.07,-3,6,-8,4,44,126,0],S:[84,88,0,.24,11,20,-10,7,10,110,0],F:[60,106,0,.16,8,19,-10,6,24,118,0]},
     throw:{G:[60,150,106,.0,0,8,-8,3,40,70,0],W:[138,222,112,-.2,-6,9,-10,4,84,88,0],S:[104,94,84,.2,9,22,-11,6,-4,40,0],F:[42,24,40,.3,11,23,-12,8,-22,20,0]},
     dig:{W:[84,122,196,-.03,-2,6,-7,2,60,104,1],S:[50,40,62,.3,8,13,-9,12,44,60,1],F:[40,34,54,.34,9,13,-9,15,36,54,1]},
     chop:{W:[92,136,222,-.1,-3,8,-8,2,60,110,1],S:[78,72,74,.19,8,14,-9,6,40,70,1],F:[64,60,62,.21,8,14,-9,7,34,60,1]},
     tap:{W:[44,146,196,.05,0,5,-5,3,30,66,0],S:[36,66,84,.16,3,6,-5,6,34,70,0],F:[34,62,78,.17,3,6,-5,6,34,70,0]},
     hands:{W:[52,92,150,.16,2,6,-6,8,44,96,0],S:[34,52,150,.29,5,7,-6,14,46,74,0],F:[30,48,150,.31,5,7,-6,15,48,70,0]}},
  put(P,k,q,R){const s=this;P[s.U]=k[0];P[s.F]=k[1];if(R.i)P[s.I]=k[2];P[s.lean]=k[3];P[s.bx]=k[4];P[s.lx]=k[5];P[s.rx]=k[6];P[s.by]=k[7];P[s.V]=k[8];P[s.G]=k[9];P[s.grip]=k[10]&&!R.p[R.Y+'i']?1:0;if(R.sh){const f=(k[8]-20)*.45;P[s.V]=R.B[s.V]+14+f;P[s.G]=R.B[s.G]+22+f;P[s.J]=f*.3}else P[s.J]=0;P[s.sway]=.3;P[s.plant]=0},
  T1:new Float32Array(27),T2:new Float32Array(27),
  /* tau: seconds since the blow landed; below 0 it is being drawn back (tw: how long that takes) */
  blow(P,R,name,tau,tw,rec,p,E){const s=this,K=s.K[name],A=s.T1,B=s.T2,at=(k,T)=>{T.set(P);s.put(T,K[k]||K.F,k,R);if(s.twoh(R))s.both(T,R,name,k)},sm=u=>u<0?0:u>1?1:u*u*(3-2*u);let a,b,u;
    if(tau<0){a=E.guard&&K.G?'G':'';b='W';u=sm(1+tau/tw)}else if(tau<.1){a='W';b='S';u=tau/.1;u=u*u*(1.6-.6*u)}else if(tau<.24){a='S';b='F';u=1-Math.pow(1-(tau-.1)/.14,2)}else{a='F';b=E.guard&&K.G?'G':'';u=sm((tau-.3)/rec)}
    if(a)at(a,A);else A.set(P);if(a==='G'&&b==='W'&&name==='hammerb'){A[s.U]+=360;A[s.F]+=360;A[s.I]+=360*0}if(b)at(b,B);else B.set(P);s.blend(P,A,B,u);
    if(a==='G'&&!b||b==='G'&&u>=1){const w=Math.sin(vt*5.2+(p.ph||0));P[s.by]+=1.1*w;P[s.bx]+=1.4*Math.sin(vt*2.6+(p.ph||0));P[s.U]+=2*w}
    if(name==='throw'){P[s.vis]=tau>.06&&tau<1?0:tau>=1?Math.min(1,(tau-1)/.25):1}},
  twoh(R){return R.k==='two'||R.k==='xbow'},
  /* both hands on one weapon: the front hand goes to a place, the weapon turns about it, the other hand follows the shaft */
  both(T,R,name,k){const s=this,q=R[R.X],go=name==='dig'||name==='chop'?{W:[-18,16,176,.8],S:[-26,46,56,.9],F:[-22,54,44,.9]}[k]:{G:[-14,28,Math.min(150,R.t0+14),.8],W:[8,-46,232,.42],S:[-32,20,84,.6],F:[-26,46,58,.6]}[k],d=0;const sh=Math.min(R.a?R.a[0]:q[0],R.b?R.b[0]:q[0]),y=q[1];T[s.hx]=sh+go[0]-q[4];T[s.hy]=y+go[1]+d-q[5];T[s.I]=go[2]-d*.8;T[s.grip]=0;T[s.two]=go[3]},
  aimx(T,R,u,kick){const s=this,q=R[R.X],r=R[R.Y],mx=(q[4]+r[4])/2,my=(q[5]+r[5])/2,sx=(R.a[0]+R.b[0])/2;T[s.hx]=(sx-24+kick*5-mx)*u;T[s.hy]=(R.a[1]+9-kick*3-my)*u;T[s.I]=R.t0+(90+kick*9-R.t0)*u;T[s.lean]=.05*u-kick*.09;T[s.lx]=9*u;T[s.rx]=-9*u;T[s.by]=4*u;T[s.head]=.06*u},
  /* a bow: the front arm holds it out, the other draws the string to the chin */
  shot(P,R,tau,cd,E){const s=this,A=s.T1,B=s.T2,sm=u=>u<0?0:u>1?1:u*u*(3-2*u),full=T=>{T[s.U]=R.k==='bow'&&R.X==='b'?90:T[s.U];s.bowarm(T,R,1);T[s.lean]=-.05;T[s.lx]=12;T[s.rx]=-11;T[s.by]=4;T[s.pull]=1;T[s.take]=1;T[s.head]=.05},rest=T=>{s.bowarm(T,R,.62);T[s.lx]=9;T[s.rx]=-9;T[s.by]=3;T[s.take]=1;T[s.pull]=0};
    A.set(P);B.set(P);const loosed=T=>{full(T);const du=R.k==='bow'&&R.X==='b'?s.U:s.V;T[s.pull]=0;T[du]-=28;T[du+(du===s.U?s.F-s.U:s.G-s.V)]-=20;T[s.lean]=-.02};if(tau>=0&&tau<.35){full(A);loosed(B);s.blend(P,A,B,sm(tau/.12));return}   /* loosed: the hand flies back */
    /* to the quiver, onto the string, and drawn as the time for the shot comes */
    rest(A);const draw=cd<.75?sm(1-cd/.6):0;if(draw>0){full(B);s.blend(P,A,B,draw);return}
    const q=tau>.35&&tau<1.15?Math.sin((tau-.35)/.8*Math.PI):0;const U=R.k==='bow'&&R.X==='b'?s.U:s.V,F=U===s.U?s.F:s.G;A[U]+=(150-A[U])*q;A[F]+=(228-A[F])*q;if(tau>=.35&&tau<.65){loosed(B);s.blend(P,B,A,sm((tau-.35)/.3))}else P.set(A)},
  bowarm(T,R,h){const s=this;if(R.k==='draw'){T[s.U]=R.B[s.U];T[s.F]=R.B[s.F];T[s.I]=R.t0;T[s.V]=R.B[s.V];T[s.G]=R.B[s.G];if(h<1)s.lower(T,R);return}
    /* U,F: the arm that has the bow at rest is the one that draws, once the bow has changed hands */
    const f=R.X==='b';if(f){T[s.V]=30+60*h;T[s.G]=50+41*h;T[s.U]=40+60*h;T[s.F]=80+30*h}else{T[s.U]=30+60*h;T[s.F]=50+41*h;T[s.V]=40;T[s.G]=80}},
  /* ---- which posture, and how far into it ---- */
  pose(p,R){let E=this.M.get(p);if(!E){E={P:new Float32Array(this.N),O:new Float32Array(this.N),T:new Float32Array(this.N),c:'',b:-9,l:0,hit:-99,iv:1.2,n:0,t:vt,atk:'',x:p.x,y:p.y,spr:''};this.M.set(p,E)}
    const s=this,B=s.base(R),P=E.T,st=p.state,sp=Math.max(1,Math.min(3,typeof speed==='number'?speed:1)),dt=Math.min(.1,Math.max(0,vt-E.t));P.set(B);
    if(E.spr!==p.spr){E.spr=p.spr;E.c=''}
    /* a blow or a stroke of work begins */
    if(p.lunge>0&&(E.l<=0||p.lunge>E.l+.04)){const d=vt-E.hit;E.iv=d>.25&&d<3.2?d:E.iv;const f=p.atkT!=null&&W.time-p.atkT<.5&&p.atk?p.atk:s.fight[st]||p.war&&!p.stT?'melee':'';E.late=f&&!(E.tau<0&&E.tau>-.25)?.12:0;E.hit=vt+(f?E.late/sp:0);E.n++;E.atk=f;if(f)E.fe=vt}E.l=p.lunge||0;
    const since=(vt-E.hit)*sp,gun=E.atk&&vt-(E.fe||-9)<4.5/sp,mv=p.moving&&!(p.lunge>0&&!gun);let c;E.guard=0;
    const rng=E.atk==='bow'||R.k==='bow'||R.k==='draw'||R.k==='xbow';E.tau=9;
    const tau=E.late&&since<0?since-.0001:since;
    if(st==='sleep'){c='sleep';s.asleep(P,R,p)}
    else if(gun&&!(p.moving&&since>.5)){c='atk';E.guard=1;s.still(P,R,p,E);const cd=p.cool>0?p.cool:9;
      if(rng&&R.k==='xbow'){const k=since>=0&&since<.4?Math.sin(Math.min(1,since/.4)*Math.PI):0,up=since<.5?1:cd<.7?1-Math.max(0,cd-.35)/.35:.22;s.aimx(P,R,Math.max(.22,Math.min(1,up)),k);E.tau=cd<.5?-cd:since}
      else if(rng&&(R.k==='bow'||R.k==='draw')){s.shot(P,R,since<0?.0:since,since<.35?9:cd,E);E.tau=cd<.6?-cd:since}
      else{const th=E.atk==='throw'||E.atk==='bow',nm=th?'throw':R.k==='slash'?((E.n+(since>.5&&cd<.42?1:0))%3===2?'stab':'slash'):R.k==='hammer'?(R.X==='b'?'hammerb':'hammer'):R.k==='thrust'?'thrust':R.k==='pole'||R.k==='over'||R.k==='two'?'pole':R.k==='staff'?(R.X==='b'?'poleb':Math.abs(R.t0)<90?'pole':'jab'):'punch',tw=.42;let q=since;if(since<0)q=-.0001-tw*(1-(1+since/.12));else if(since>.5&&cd<tw)q=-cd;E.tau=q;
        if(since<0)q=-tw*Math.min(1,-since/.12);if(E.nm!==nm&&E.c==='atk'&&since>.12){E.O.set(E.P);E.b=vt;E.D=.16}E.nm=nm;s.blow(P,R,R.has?nm:'punch',q,tw,.34,p,E)}}
    else if(mv){c=p.run?'run':'walk';const S=Smooth.state(p),run=p.run?1:0,u=Smooth.step(p,this.stride(R,run)*HUMAN.h*1.1*PeopleArt.scale(p),run?3.3:2.45);if(R.k==='draw')s.lower(P,R);s.steps(P,R,u,run,p,E)}
    else{Smooth.step(p,0);s.still(P,R,p,E);c=st;
      if(!E.atk&&since<E.iv*1.45+.1&&E.n){c='work';let q=since;if(since>E.iv*.42)q=-(E.iv*sp-since);if(q>0&&since>E.iv*sp)q=since;const dig=st==='chop'||st==='sticks'?'chop':'dig',tool=R.k==='over'||R.k==='two'||R.k==='pole'||R.k==='thrust'&&/farmer/.test(p.spr);
          const nm=!R.has?'hands':R.k==='hammer'?'tap':R.k==='slash'?(st==='chop'||/woodcut|carpen/.test(p.spr)?'chop':'tap'):tool?dig:'hands',tw=Math.min(.6,E.iv*.5);E.tau=q;const it=P[s.I];s.blow(P,R,nm,q<0?Math.max(-tw,q):q,tw,Math.max(.2,E.iv*.25),p,E);if(nm==='hands'&&R.i){P[s.I]=it;P[s.U]=B[s.U]*.6+P[s.U]*.4;P[s.F]=B[s.F]*.6+P[s.F]*.4}}
      else if(s.sit[st]){c='sit';P[s.plant]=R.pl;const e=st==='eat'||st==='pireat'?Math.max(0,Math.sin(vt*1.5+(p.ph||0)*3)):0;P[s.by]+=R.l?43:24;P[s.lx]=21;P[s.rx]=9;P[s.lean]+=.05;if((R.p[R.Y+'i']||!(R.has&2))&&!R.p[R.X+'i']){P[s.U]=26+e*20;P[s.F]=78+e*62}else{P[s.V]=26+e*20;P[s.G]=78+e*62}P[s.head]+=.06+e*.05;if(!R.i&&!R.p[R.Y+'i']&&R.has&2){P[s.U]=30;P[s.F]=70}}
      else if(st==='fish'){P[s.bx]+=1;P[s.lx]=6;P[s.rx]=-5;P[s.by]+=3;if(R.k==='over'){const j=Math.max(0,Math.sin(vt*.9+(p.ph||0)))**12;P[s.U]=46+j*14;P[s.F]=84+j*16;P[s.I]=118+Math.sin(vt*1.3)*2+j*18}else{P[s.lean]+=.16;P[s.V]=40;P[s.G]=66+Math.sin(vt*2.1)*6}}
      else if(s.crouch[st]){c='crouch';P[s.plant]=R.pl&&R.k!=='slash'&&R.k!=='hammer'?1:0;const q=Math.sin(vt*3+(p.ph||0)*3),q2=Math.sin(vt*3+(p.ph||0)*3+2.1),wm=st==='warm';P[s.by]+=R.l?27:15;P[s.lx]=15;P[s.rx]=-9;P[s.lean]+=(wm?.1:.31)+.03*q;P[s.head]+=wm?0:.08;P[s.V]=(wm?46:40)+q*(wm?2:9);P[s.G]=(wm?88:52)+q*(wm?3:12);if(!R.i||R.k==='slash'||R.k==='hammer'){P[s.U]=(wm?46:38)+q2*(wm?2:9);P[s.F]=(wm?86:50)+q2*(wm?3:12);if(R.i)P[s.I]=P[s.F]+35}}
      else if(s.kneel[st]){c='kneel';P[s.plant]=R.pl;const q=.5-.5*Math.cos(vt*.8+(p.ph||0));s.knee(P,R);P[s.lean]+=.09+.17*q;P[s.head]+=.12;if(R.sh){P[s.V]=B[s.V]+8;P[s.G]=B[s.G]+12}else{P[s.V]=26;P[s.G]=104}if(!R.i){P[s.U]=26;P[s.F]=108}}
      else if(st==='ritual'||st==='rite'||st==='chant'){P[s.plant]=0;const q=.5+.5*Math.sin(vt*1.5+(p.ph||0));P[s.V]=88+46*q;P[s.G]=132+36*q;if(!R.i){P[s.U]=88+46*q;P[s.F]=130+38*q}else{P[s.U]+=14*q;P[s.F]+=14*q;P[s.hy]-=6*q}P[s.lean]+=-.07*q;P[s.by]+=2*(1-q);P[s.turn]=Math.sin(vt*.75)*1}
      else if(st==='cheer'||st==='protest'){c='cheer';P[s.plant]=0;const q=Math.abs(Math.sin(vt*3.4+(p.ph||0)*5));P[s.V]=100+50*q;P[s.G]=150+28*q;P[s.U]+=(R.i?30:92)*q;P[s.F]+=(R.i?30:120)*q;if(R.i)P[s.I]=Math.min(190,R.t0)+8*q;P[s.by]-=3.5*q;P[s.ly]=P[s.ry]=2.5*q}
      else if(st==='play'){P[s.plant]=0;const q=Math.sin(vt*6+(p.ph||0)*5),j=Math.abs(q);P[s.by]-=9*j;P[s.ly]=9*j+Math.max(0,q)*8;P[s.ry]=9*j+Math.max(0,-q)*8;P[s.V]+=30+44*q;P[s.G]+=60+34*q;P[s.U]+=(R.i?.3:1)*(30-44*q);P[s.F]+=(R.i?.3:1)*(60-34*q)}
      else if(s.talk[st]){const f=vt*1.15+(p.ph||0)*7+(p.id||0),on=Math.max(0,Math.sin(f*.55)),q=Math.sin(f*2.7)+.5*Math.sin(f*4.3),y=!R.p[R.Y+'i']&&R.k!=='two'&&R.k!=='xbow';if(y){P[s.V]+=(24+q*9-P[s.V]*.3)*on;P[s.G]+=(84+q*20-P[s.G])*on}else if(R.has&1&&!R.i){P[s.U]+=14*on;P[s.F]+=(80+q*18-P[s.F])*on}P[s.head]+=.035*q*on;P[s.lean]+=.02*on}
      else if(s.creep[st]){P[s.by]+=15;P[s.lean]+=.2;P[s.lx]=9;P[s.rx]=-8}
      else c='still'}
    /* struck: thrown back for a moment */
    if(p.hit>0){const q=Math.sin(Math.min(1,p.hit/.35)*Math.PI*.5);P[s.lean]-=.2*q;P[s.bx]-=5*q;P[s.head]-=.12*q;P[s.by]+=3*q;P[s.V]+=26*q;P[s.G]+=30*q}
    if(c!==E.c){E.O.set(E.P);E.b=E.c&&vt-E.t<.6&&vt>=E.t?vt:-9;E.D=c==='atk'?.14:c==='sleep'||E.c==='sleep'?.6:c==='kneel'?.7:c==='sit'||E.c==='sit'||E.c==='kneel'?.55:c==='crouch'?.5:E.c==='crouch'?.4:c==='cheer'||E.c==='cheer'?.42:c==='run'||c==='walk'?.24:.32;E.c=c}
    const w=(vt-E.b)/E.D;if(w>=0&&w<1)s.blend(E.P,E.O,P,w*w*(3-2*w));else E.P.set(P);E.t=vt;return E.P},
  /* on one knee: the front shin upright, the back knee on the ground and the foot on its toes */
  knee(P,R){const s=this;if(!R.l){P[s.by]+=17;P[s.lx]=8;P[s.rx]=-6;return}const f=R.near==='r'?'l':'r',b=R.near,F=R[f+'L'],B=R[b+'L'],set=(n,x,y,r)=>{P[n==='l'?s.lx:s.rx]=x;P[n==='l'?s.ly:s.ry]=y;P[n==='l'?s.lr:s.rr]=r};P[s.by]+=B[1]*.92;set(f,F[0]*.72,0,0);set(b,-B[1]*.8,5,-46)},
  /* asleep: arms at the sides, a slow breath */
  asleep(P,R,p){const s=this,b=Math.sin(vt*1.1+(p.ph||0));P.set(s.base(R));P[s.U]=9+b;P[s.F]=20+b*1.5;P[s.V]=-6-b;P[s.G]=26;P[s.low]=b*.9;P[s.lx]=3;P[s.rx]=-3;P[s.rr]=8;P[s.lr]=14;if(R.i&&R.k!=='two'&&R.k!=='xbow')P[s.I]=Math.abs(R.t0)>120?R.t0:8;if(R.k==='bow')P[s.F]=R.B[s.F]},
  /* struck down: arms and legs as they fell (k: which of a few ways) */
  dead(P,R,n){const s=this,a=(n*37)%100/100,b=(n*61)%100/100;P.set(s.base(R));P[s.U]=-34+a*96;P[s.F]=P[s.U]+18+b*50;P[s.V]=52-b*92;P[s.G]=P[s.V]+12+a*44;P[s.lx]=10+a*9;P[s.ly]=a*10;P[s.rx]=-8-b*8;P[s.ry]=b*7;P[s.lr]=12;P[s.rr]=-14;P[s.head]=(a-.5)*.34;P[s.J]=20*(b-.5);if(R.i)P[s.I]=P[s.F]+60*(b-.4);if(s.twoh(R)){P[s.hy]=10;P[s.hx]=-8;P[s.I]=R.t0-30*a}},
  /* the whole figure turned about its feet to the ground: u 0 upright .. 1 lying; side +1 on the back, -1 on the face */
  tip(u,flip,side){const e=u*u*(3-2*u),a=flip*side*e*1.5708,q=1-.4*e,c=Math.cos(a),z=Math.sin(a);return[c,z*q,-z,c*q]},
  /* one who sleeps, or is just lying down or getting up: how far, 0..1 */
  bed(p,on){const E=this.M.get(p),t=p._pl||(p._pl={u:on?1:0,t:vt});if(!E&&on)t.u=1;const d=vt-t.t;if(d>.8||d<0)t.u=on?1:0;else t.u=Math.max(0,Math.min(1,t.u+(on?d/.95:-d/.7)));t.t=vt;return t.u},
  body(g,b,pc){const R=this.R[b.spr],D=CIV_SPRITES[b.spr];if(!R||!D||!this.on())return;const H=HUMAN.h*PeopleArt.scale({age:b.age,spr:b.spr,tribe:0})*pc*ANIMAL_SCALE;if(H<2.5)return;const t=Math.max(0,vt-b.t0),flip=b.face>0?1:-1,n=b.n||0,side=n%5<3?1:-1,age=(W.time-b.at)/DAY,al=age>1.2?Math.max(0,1-(age-1.2)/.3):1;
    b.id=b.id||n;b.kids=[];b.state='dead';if(!b._pp)b._pp=new Float32Array(this.N);const A=this.T1,B=this.T2,P=b._pp;A.set(this.base(R));this.dead(B,R,n);
    /* the knees give way, then the body goes over and comes to rest */
    A[this.by]=22*Math.min(1,t/.38);A[this.lean]=-.12*side;A[this.lx]=9;A[this.rx]=-7;const u=Math.min(1,Math.max(0,(t-.16)/.62)),w=u*u*(1.7-.7*u);this.blend(P,A,B,Math.min(1,Math.max(0,(t-.1)/.6)));const j=t>.78&&t<1.05?Math.sin((t-.78)/.27*Math.PI)*.045:0;
    const q=this.tip(w-j,flip,side);b._pq=q;g.setTransform(1,0,0,1,0,0);g.globalAlpha=Light.alpha*.6*al;const[sw,sh2,ox]=Light.shadowBox(H*(.3+.24*w),0);g.drawImage(TreeSprites.shadow,b.sx+flip*side*H*.42*w-sw/2+ox,b.sy-sh2*.3,sw,sh2*.5);g.globalAlpha=al;b._P=P;this.draw(g,b,H,flip,b.sx,b.sy,0);g.globalAlpha=1},
  /* ---- seen from far off (up to FAR pixels tall) those who walk, run or stand are put together once, 12 moments of a step, and laid down as one small picture ---- */
  FAR:46,strips:new Map(),bytes:0,busy:{sit:1,crouch:1,kneel:1,creep:1},
  far(g,p,R,H,flip,sx,sy){const st=p.state;if(p.lunge>0||p.hit>0||W.time-(p.atkT||-99)<3)return false;if(!p.moving&&(this.sit[st]||this.crouch[st]||this.kneel[st]||this.creep[st]||this.fight[st]||st==='fish'||st==='ritual'||st==='rite'||st==='chant'||st==='cheer'||st==='protest'||st==='play'||st==='sleep'))return false;const E=this.M.get(p);if(E&&!p.moving&&vt-E.hit<4&&vt>=E.hit)return false;
    const big=H>23?1:0,run=p.moving&&p.run?1:0,c=p.moving?(run?'r':'w'):'s',n=p.moving?12:1,h=big?46:23,k=p.spr+c+big;let T=this.strips.get(k);
    if(!T){if((this.made||0)>=3&&this.mt===vt)return false;if(this.mt!==vt){this.mt=vt;this.made=0}const S=Sheets.need('pu_'+p.spr);if(!S.L[1])return false;this.made++;const cw=Math.ceil(h*1.7),ch=Math.ceil(h*1.4),cv=el('canvas');cv.width=cw*n;cv.height=ch;const G=cv.getContext('2d'),q={spr:p.spr,ph:0,id:0,age:30,state:'idle',kids:[],carry:0};
      for(let i=0;i<n;i++){const P=new Float32Array(this.N);P.set(this.base(R));if(R.k==='draw')this.lower(P,R);if(p.moving)this.steps(P,R,i/n,run,q,null);q._P=P;G.setTransform(1,0,0,1,0,0);G.save();G.beginPath();G.rect(i*cw,0,cw,ch);G.clip();this.draw(G,q,h,1,(i+.5)*cw,h*1.22,0);G.restore()}
      T={cv,cw,ch,n,h,b:cw*n*ch*4};this.strips.set(k,T);this.bytes+=T.b;
      while(this.bytes>(LEAN?6e6:16e6)){const o=this.strips.entries().next().value;if(o[1]===T)break;this.strips.delete(o[0]);this.bytes-=o[1].b;o[1].cv.width=o[1].cv.height=0}}
    else{this.strips.delete(k);this.strips.set(k,T)}
    let i=0;if(p.moving){Smooth.state(p);i=Math.floor(Smooth.step(p,this.stride(R,run)*HUMAN.h*1.1*PeopleArt.scale(p),run?3.3:2.45)*12+.5)%12}const f=H/T.h;g.setTransform(f*flip,0,0,f,sx,sy);g.drawImage(T.cv,i*T.cw,0,T.cw,T.ch,-T.cw/2,-T.h*1.22,T.cw,T.ch);g.setTransform(1,0,0,1,0,0);return true},
  /* ---- one person. sx,sy the ground point; H the height on the screen ---- */
  draw(g,p,H,flip,sx,sy,wade){const R=this.R[p.spr],D=CIV_SPRITES[p.spr],S=Sheets.need('pu_'+p.spr);if(!R||!S||!S.L||p.age<3&&!R.l)return false;if(H<=this.FAR&&!wade&&!p._P&&!p._pq&&this.far(g,p,R,H,flip,sx,sy))return true;if(this.nt!==vt){this.nt=vt;this.n=0}if(++this.n>this.TOP&&H<60)return false;
    const k=H/(R.o?R.o[2]:R.h);let l=Sheets.lvl(S,k);if(LEAN){if(!(S.top<=l))S.top=l;if(!S.L[l]){Sheets.soon(S);l=1}}const im=S.L[l],z=1/(1<<l),P=p._P||this.pose(p,R),s=this,rad=.0174533,tiny=H<26;
    const o0=R.o?R.o[0]:D.ax,ax=R.M?R.w-o0*R.w:o0*R.w,ay=(R.o?R.o[1]:D.ay)*R.h,kf=k*flip,ox=sx-kf*ax,oy=sy-k*ay;
    if(wade){g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(sx-H,sy-H*1.4,H*2,H*1.4);g.clip()}
    const sink=wade?wade*R.h:0;
    /* a part, under the 2x3 matrix (a c e / b d f) in the space of the picture */
    const Q=p._pq,put=(a,b,c,d,e,f)=>{if(Q){e-=sx;f-=sy;g.setTransform(Q[0]*a+Q[2]*b,Q[1]*a+Q[3]*b,Q[0]*c+Q[2]*d,Q[1]*c+Q[3]*d,sx+Q[0]*e+Q[2]*f,sy+Q[1]*e+Q[3]*f)}else g.setTransform(a,b,c,d,e,f)};
    const part=(n,a,b,c,d,e,f)=>{const q=R.p[n];if(!q)return;put(kf*a,k*b,kf*c,k*d,ox+kf*e,oy+k*f);g.drawImage(im,q[0]*z,q[1]*z,q[2]*z,q[3]*z,q[4],q[5],q[2],q[3])};
    const about=(n,x,y,t,X,Y)=>{const c=Math.cos(t),q=Math.sin(t);part(n,c,q,-q,c,X-(c*x-q*y),Y-(q*x+c*y))};
    const bx=-P[s.bx],by=P[s.by]+sink,ln=-P[s.lean],cl=Math.cos(ln),sl=Math.sin(ln),hx=R.cx,hy=R.l?R.g-10:R.s[0],T=(x,y)=>[hx+bx+cl*(x-hx)-sl*(y-hy),hy+by+sl*(x-hx)+cl*(y-hy)];
    const X=R.X,Y=R.Y,back=R.k==='over'&&P[s.I]>R.t0-34&&P[s.I]<R.t0+30&&Math.abs(P[s.F]-R.B[s.F])<40;
    /* where the arms are */
    const slide=P[s.plant]*Math.max(0,P[s.by])*.72,wr=d=>d-360*Math.round(d/360),deg=57.29578,L={},arm=(n,U,F,I,main)=>{const q=R[n];if(!q)return;let u=P[U],f=P[F];const A=R[n+'L'];
        if(main===1&&s.twoh(R)){const a=s.ik(q[0],q[1],q[4]+P[s.hx],q[5]+P[s.hy],A[0],A[1],R[n+'w']||(R[n+'w']=s.bend(q)));u+=wr(a[0]-u);f+=wr(a[1]-f)}
        else if(main===1&&P[s.plant]>.01){/* the hand stays on the staff, which stands on the ground, while the body goes down or breathes */const X0=q[4]-hx-bx,Y0=q[5]+slide-hy-by,a=s.ik(q[0],q[1],hx+cl*X0+sl*Y0,hy-sl*X0+cl*Y0,A[0],A[1],R[n+'w']||(R[n+'w']=s.bend(q))),w=P[s.plant];u+=wr(a[0]-u)*w;f+=wr(a[1]-f)*w}
        else if(main===2&&(s.twoh(R)||P[s.grip]>.01)){const o=L[X],m=R[X];let gx,gy;const t=(P[s.I]-R.t0)*rad,c=Math.cos(t),z2=Math.sin(t);if(s.twoh(R)){const vx=(q[4]-m[4])*P[s.two],vy=(q[5]-m[5])*P[s.two];gx=o.hx0+c*vx-z2*vy;gy=o.hy0+z2*vx+c*vy}else{const d=P[s.I]*rad,e=R.k==='over'?30:-27;gx=o.hx0-Math.sin(d)*e;gy=o.hy0+Math.cos(d)*e}
          const a=s.ik(q[0],q[1],gx,gy,A[0],A[1],s.twoh(R)?(R[n+'w']||(R[n+'w']=s.bend(q))):1),rd=Math.hypot(gx-q[0],gy-q[1]),w=s.twoh(R)?1:P[s.grip]*Math.max(0,Math.min(1,(A[0]+A[1]+14-rd)/16));u+=wr(a[0]-u)*w;f+=wr(a[1]-f)*w}
        else if(main===3){const a=s.ik(q[0],q[1],P.px,P.py,A[0],A[1],-1),w=P[s.pull];u+=wr(a[0]-u)*w;f+=wr(a[1]-f)*w}
        const tu=(u-R.B[U])*rad,tf=(f-R.B[F])*rad,c=Math.cos(tu),z1=Math.sin(tu),c2=Math.cos(tf),z2=Math.sin(tf),ex=q[0]+c*(q[2]-q[0])-z1*(q[3]-q[1]),ey=q[1]+z1*(q[2]-q[0])+c*(q[3]-q[1]),vx=q[4]-q[2],vy=q[5]-q[3];
        L[n]={tu,tf,ex,ey,hx0:ex+c2*vx-z2*vy,hy0:ey+z2*vx+c2*vy}};
    const bow=R.k==='bow'&&P[s.take]>.01;
    if(bow&&X==='a'){/* the bow is in the front hand already */arm(X,s.U,s.F,s.I,0);const o=L[X];P.px=o.hx0+22+34*P[s.pull];P.py=o.hy0;arm(Y,s.V,s.G,s.J,3)}
    else if(bow){/* the bow goes over to the front hand; the other draws */arm(Y,s.V,s.G,s.J,0);const o=L[Y];P.px=o.hx0+(R[X][0]>R[Y][0]?1:-1)*(22+34*P[s.pull]);P.py=o.hy0;arm(X,s.U,s.F,s.I,3)}
    else{arm(X,s.U,s.F,s.I,1);arm(Y,s.V,s.G,s.J,2)}
    const limb=n=>{const q=R[n],o=L[n];if(!o)return;const a=T(q[0],q[1]),e=T(o.ex,o.ey);about(n+'1',q[0],q[1],o.tu+ln,a[0],a[1]);about(n+'2',q[2],q[3],o.tf+ln,e[0],e[1])};
    const hold=(n,t,al)=>{const q=R[n],o=L[n];if(!R.p[n+'i']||al<=.02)return;const h=T(q[4]===undefined?R.n[0]:o.hx0,o.hy0);const g0=g.globalAlpha;if(al<1)g.globalAlpha=al*g0;about(n+'i',q[4],q[5],t,h[0],h[1]-(n===X?slide:0));if(al<1)g.globalAlpha=g0};
    const tI=(P[s.I]-R.t0)*rad+ln*(1-P[s.plant]),tJ=P[s.J]*rad+(R.sh?ln*.5:0);
    /* behind everything: the cape, the tool over the shoulder */
    if(R.p.c){/* sewn to the trunk at the hem, below it hangs and trails */const w=P[s.sway]*.13+Math.sin(vt*2.1+(p.ph||0))*.012+sl*.7,a=cl,b=sl,c=cl*w-sl,d=sl*w+cl,e=hx+bx-(cl*hx-sl*hy)-cl*w*R.g,f=hy+by-(sl*hx+cl*hy)-sl*w*R.g;part('c',a,b,c,d,e,f)}
    if(back&&R.p[X+'i'])hold(X,tI,P[s.vis]);
    const Z=s.M.get(p),swept=Z&&Z.vt!==vt&&vt-Z.vt<.05&&Z.tau>=0&&Z.tau<.26&&Z.c==='atk'&&H>60?tI-Z.tI:0,blur=()=>{const o=L[X],ox0=o.hx0,oy0=o.hy0;for(let i=1;i<4;i++){const m=i/4;o.hx0=ox0+(Z.hx-ox0)*m;o.hy0=oy0+(Z.hy-oy0)*m;hold(X,tI-swept*m,(.4-.09*i)*P[s.vis])}o.hx0=ox0;o.hy0=oy0},blurs=Math.abs(swept)>.1&&Math.abs(swept)<2&&L[X]&&R.p[X+'i']&&!back;
    /* legs, the far one first */
    if(R.l){if(!tiny||1)for(const n of R.near==='r'?['l','r']:['r','l']){const q=R[n],A=R[n+'L'],fx=-P[n==='l'?s.lx:s.rx],fy=-P[n==='l'?s.ly:s.ry]+(sink?sink:0),r=P[n==='l'?s.lr:s.rr]*rad,h0=q[0]+bx,h1=q[1]+by,tx=q[4]+fx,mn=(A[0]+A[1])*.62*Math.max(0,Math.min(1,(16-P[s.by])/6)),ty=Math.max(q[5]+fy,mn>Math.abs(tx-h0)?h1+Math.sqrt(mn*mn-(tx-h0)*(tx-h0)):-1e9),a=s.ik(h0,h1,tx,ty,A[0],A[1],-1),u0=Math.atan2(q[0]-q[2],q[3]-q[1]),tu=a[0]*rad-u0;
        /* the thigh turns at the hip; the shin goes from the knee to the ankle, while the foot keeps the angle it should have */
        about(n+'1',q[0],q[1],tu,h0,h1);const kx=h0-Math.sin(a[0]*rad)*A[0],ky=h1+Math.cos(a[0]*rad)*A[0],vx=q[4]-q[2],vy=Math.max(7,q[5]-q[3]),f=a[1]*rad,nx=-Math.sin(f)*A[1],ny=Math.cos(f)*A[1],sw=Math.abs(f-Math.atan2(-vx,vy)),rr=sw>.5?r*.35+(f-Math.atan2(-vx,vy))*.65*(sw-.5>.4?1:(sw-.5)/.4)+r*.65*(1-(sw-.5>.4?1:(sw-.5)/.4)):r,ex=Math.cos(rr),ey=Math.sin(rr),cx=(nx-ex*vx)/vy,cy=(ny-ey*vx)/vy;
        part(n+'2',ex,ey,cx,cy,kx-(ex*q[2]+cx*q[3]),ky-(ey*q[2]+cy*q[3]))}
      about('t',hx,hy,ln,hx+bx,hy+by)}
    else{const q=R.p.t,wy=R.s[0],fr=Math.max(P[s.lx],P[s.rx]),bk=Math.min(P[s.lx],P[s.rx]),lowr=Math.max(.45,1-Math.max(0,P[s.by]-1)/(R.s[1]-wy)),w=((fr*.42+bk*.18)+P[s.sway]*-3+Math.sin(vt*1.9+(p.ph||0))*.7)/(R.s[1]-wy);
      for(const n of['l','r'])part(n+'2',1,0,0,1,-P[n==='l'?s.lx:s.rx]*.9,-P[n==='l'?s.ly:s.ry]+sink);
      if(q){const ov=3+Math.min(16,Math.abs(sl)*q[2]*.62),top=Math.max(2,Math.min(q[3]-2,wy-q[5]+2)),t0=Math.max(0,top-ov),wx=1+Math.max(0,fr-bk)*.0022;
        put(kf*wx,0,-kf*w*(lowr),k*lowr,ox+kf*(bx+hx*(1-wx)+w*wy*lowr),oy+k*(by*(1)+wy*(1-lowr)));g.drawImage(im,q[0]*z,(q[1]+t0)*z,q[2]*z,(q[3]-t0)*z,q[4],q[5]+t0,q[2],q[3]-t0);
        const c=cl,e=hx+bx-(c*hx-sl*hy),f=hy+by-(sl*hx+c*hy);put(kf*c,k*sl,-kf*sl,k*c,ox+kf*e,oy+k*f);g.drawImage(im,q[0]*z,q[1]*z,q[2]*z,top*z,q[4],q[5],q[2],top)}}
    {const n=T(R.n[0],R.n[1]);about('h',R.n[0],R.n[1],ln*.45-P[s.head],n[0]-P[s.turn],n[1]-P[s.low]*.4)}
    /* the arms and what they hold; a shield is before its arm */
    const second=()=>{const in_=!R.sh||Y==='a';if(in_)hold(Y,R.sh&&L[Y]?L[Y].tf+ln:tJ,1);limb(Y);if(!in_)hold(Y,tJ,1)};
    if(bow){const d=X==='a'?Y:X;limb(d);s.bow(g,p,R,P,L,T,part,about,ln,k,kf,ox,oy);limb(d===X?Y:X)}
    else{second();if(blurs&&R.k!=='bow')blur();if(Z&&Z.vt!==vt&&L[X]){Z.vt=vt;Z.tI=tI;Z.hx=L[X].hx0;Z.hy=L[X].hy0}if(!back)hold(X,R.k==='bow'?tJB(P,s,R,rad)+ln:tI,P[s.vis]);if(R.k==='bow'&&!Q)s.string(g,R,L,T,tJB(P,s,R,rad)+ln,kf,k,ox,oy,null);limb(X)}
    if(wade)g.restore();g.setTransform(1,0,0,1,0,0);return true},
  bend(q){const A=Math.hypot(q[2]-q[0],q[3]-q[1]),C=Math.hypot(q[4]-q[2],q[5]-q[3]),t=Math.atan2(q[0]-q[2],q[3]-q[1])*57.29578,e=w=>{const d=Math.abs(this.ik(q[0],q[1],q[4],q[5],A,C,w)[0]-t)%360;return Math.min(d,360-d)};return e(1)<=e(-1)?1:-1},
  /* the string of a bow from tip to tip, or drawn to the hand (to: a point of the picture) */
  string(g,R,L,T,t,kf,k,ox,oy,to,at){const q=R[R.X],o=L[R.X],h=at||T(o.hx0,o.hy0),c=Math.cos(t),z=Math.sin(t),i=R.i,P=(x,y)=>[ox+kf*(h[0]+c*(x-q[4])-z*(y-q[5])),oy+k*(h[1]+z*(x-q[4])+c*(y-q[5]))],a=P(i[0],i[1]),b=P(i[2],i[3]);if(k<.12)return;
    g.setTransform(1,0,0,1,0,0);g.strokeStyle='rgba(226,214,188,.85)';g.lineWidth=Math.max(.6,k*1.3);g.beginPath();g.moveTo(a[0],a[1]);if(to)g.lineTo(ox+kf*to[0],oy+k*to[1]);g.lineTo(b[0],b[1]);g.stroke()},
  bow(g,p,R,P,L,T,part,about,ln,k,kf,ox,oy){const s=this,X=R.X,Y=R.Y,q=R[X],w=P[s.take],A=X==='a'?L[Y]:L[X],B=X==='a'?L[X]:L[Y],a=T(A.hx0,A.hy0),b=T(B.hx0,B.hy0),h=X==='a'?b:[a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w];
    /* turned so that its back looks ahead */
    if(R.bt===undefined){const i=R.i,mx=(i[0]+i[2])/2,my=(i[1]+i[3])/2;let t=Math.PI-Math.atan2(q[5]-my,q[4]-mx);if(t>Math.PI)t-=6.2832;R.bt=t}
    const t=R.bt*w+ln*.4,pull=T(A.hx0,A.hy0);about(X+'i',q[4],q[5],t,h[0],h[1]);const d=P[s.pull],to=d>.05?pull:null;s.string(g,R,L,T,t,kf,k,ox,oy,to,h);
    if((d>.05||w>.9&&P[s.pull]>0)&&k>.12){const x0=ox+kf*pull[0],y0=oy+k*pull[1],x1=ox+kf*(h[0]-15),y1=oy+k*(h[1]);s.arrow(g,x0,y0,x1,y1,k)}},
  arrow(g,x0,y0,x1,y1,k){const a=Math.atan2(y1-y0,x1-x0),c=Math.cos(a),z=Math.sin(a);g.setTransform(1,0,0,1,0,0);g.strokeStyle='#6d4a2c';g.lineWidth=Math.max(.8,k*1.9);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.fillStyle='#b9bdc2';g.beginPath();g.moveTo(x1+c*k*8,y1+z*k*8);g.lineTo(x1-z*k*3,y1+c*k*3);g.lineTo(x1+z*k*3,y1-c*k*3);g.fill();g.strokeStyle='#e8e0cc';g.lineWidth=Math.max(.8,k*2.6);g.beginPath();g.moveTo(x0+c*k*3,y0+z*k*3);g.lineTo(x0+c*k*11,y0+z*k*11);g.stroke()}
};
/* how a bow hangs from the hand that carries it */
const tJB=(P,s,R,rad)=>(P[s.F]-R.B[s.F])*.6*rad;
