/* ---- src/ui/cinema_gl.js ---- */
'use strict';
/* ===== The opening, drawn =====
   A small WebGL2 renderer used only while the opening plays (src/ui/cinema.js directs it) and thrown away afterwards.
     sky      nebulae marched through a block of noise, in three depths
     points   the stars of the universe, the great spiral, the dust that becomes the world: all placed by the vertex
              shader from their number alone, so nothing is computed or sent per frame
     bodies   rocks hewn from a ball of triangles: the swarm round the world being born, the one that strikes it, its moon
     bake     what does not change (the crust and its craters, the storms, the fine coasts) is drawn once into textures and kept
     planet   the REAL map of the world just made, bent onto a globe: its heights are marched (mountains stand out on the
              rim), its colours are the game's own ground picture (W.LC over W.WC). Magma, sea level, the rise of the land
              and the spread of nature are only states of it.
     game     the game's own canvases, regraded: ground not yet touched by the wave of nature is bare rock
     light    spark, sun, flares; then bloom, shafts of light, clouds one flies through, tone, grain
   Everything is a function of CineGL.S (numbers), so any moment can be drawn at any time. */
const CineGL={
  LON:3.49,LAT:2.79,HS:.036,   /* what part of the globe the map covers (radians), and how high its highest land stands (radii) */
  gl:null,q:.8,S:{},
  COMMON:`#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
uniform sampler3D uN;uniform float T;
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uN,(i+f+.5)/32.,0.).r;}
const mat3 RM=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int o){float a=.5,s=0.,w=0.;for(int i=0;i<o;i++){s+=a*n3(p);w+=a;a*=.5;p=RM*p*2.03+7.1;}return s/w;}
float rid(vec3 p,int o){float a=.5,s=0.,w=0.;for(int i=0;i<o;i++){s+=a*(1.-abs(n3(p)*2.-1.));w+=a;a*=.5;p=RM*p*2.07+3.7;}return s/w;}
float sat(float x){return clamp(x,0.,1.);}
`,
  FULL:`#version 300 es
out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p;gl_Position=vec4(p,0.,1.);}`,
  SKY:`in vec2 v;out vec4 o;uniform vec3 uCam,uF,uR,uU;uniform vec2 uTan;uniform vec3 uG,uGu,uGv;uniform vec4 uGp;/* the great spiral: how wide, how bright, how far turned, how far gathered */
vec3 spiral(vec3 rd){vec3 n=cross(uGu,uGv);float dn=dot(rd,n);if(abs(dn)<.004)return vec3(0.);float t=dot(uG-uCam,n)/dn;if(t<0.)return vec3(0.);vec3 h=uCam+rd*t-uG;vec2 q=vec2(dot(h,uGu),dot(h,uGv))/uGp.x;float r=length(q);if(r>1.6)return vec3(0.);
 float a=atan(q.y,q.x)+uGp.z/(.35+r)+(1.-uGp.w)*2.5*(1.-r),lg=log(r*9.+.3)*1.9,nn=fbm(vec3(q*5.5+20.,2.),5),n2=fbm(vec3(q*15.,8.),4);float ph=a-lg+(nn-.5)*1.5;float arm=pow(.5+.5*cos(ph*3.),2.2),arm2=pow(.5+.5*cos(ph*3.+2.),3.);
 float disc=exp(-r*3.1)*smoothstep(1.25,.35,r),dust=smoothstep(.48,.68,n2+.10*cos(ph*3.-.9))*smoothstep(.06,.22,r);vec3 c=mix(vec3(1.,.70,.40),vec3(.34,.52,1.),smoothstep(.06,.55,r))*disc*(.16+1.9*arm+.5*arm2)*(.35+1.3*nn);c+=vec3(1.,.25,.42)*pow(smoothstep(.52,.80,n2),2.)*arm*disc*2.2*smoothstep(.12,.3,r);c*=1.-dust*.78;c+=vec3(1.,.76,.46)*(exp(-r*r*260.)*2.4+exp(-r*13.)*1.1);return c*uGp.y*mix(.15,.55,uGp.w);}
uniform vec4 uSky;/* x light, y how far it has unfolded, z hue, w detail */
void main(){vec3 rd=normalize(uF+v.x*uTan.x*uR+v.y*uTan.y*uU);vec3 c=vec3(0.);
 if(uSky.x>.002){float dn=0.;vec3 off=uCam*.0022;float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));int n=int(uSky.w);
  for(int i=0;i<n;i++){float t=.9+(float(i)+jit)*(3.4/float(n));vec3 p=off+rd*t*(1.7-.7*uSky.y);
   vec3 w=vec3(n3(p*1.1+4.),n3(p*1.1+9.),n3(p*1.1+17.))-.5;float d=fbm(p*2.1+w*1.9,5);
   float band=exp(-pow(dot(rd,normalize(vec3(.25,.92,-.3)))*1.9+(w.x)*.9,2.));   /* the river of light across the sky */
   float fi=rid(p*3.4+w*2.4+3.,4);d=pow(smoothstep(.50-.09*band,.84,d),1.7)*(.10+1.35*band)*(.25+3.4*pow(smoothstep(.52,.92,fi),1.6));float dk=smoothstep(.50,.74,fbm(p*3.6+w*3.+21.,3))*band;
   float h=n3(p*.75+30.)+uSky.z;vec3 a=mix(vec3(.10,.16,.52),vec3(.62,.16,.46),smoothstep(.32,.62,h));a=mix(a,vec3(1.,.52,.22),smoothstep(.62,.90,h+d*.16));a=mix(a,vec3(.12,.46,.62),smoothstep(.36,.12,h));
   c+=(1.-dn)*d*a*(1.-dk*.85)*(3.5/float(n));dn+=(1.-dn)*(d*.10+dk*.14);}
  c*=uSky.x;if(uGp.y>.002)c=c*(1.-.6*uGp.y*exp(-pow(max(acos(clamp(dot(rd,normalize(uG-uCam)),-1.,1.))*1.7-.1,0.),2.)*3.))+spiral(rd);c+=vec3(.0035,.005,.012)*uSky.x;}
 o=vec4(c,1.);}`,
  /* every point is worked out from its number */
  PTV:`uniform vec3 uCam,uF,uR,uU;uniform vec2 uTan;uniform vec2 uRes;uniform int uMode;uniform vec4 uA,uB;uniform vec3 uG,uGu,uGv;uniform float uPx;out vec3 c;out float soft;
uint h1(uint x){x=x*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return(x>>22u)^x;}
float RI(int i,int k){return float(h1(uint(i)*8u+uint(k)))/4294967295.;}
/* a stone that falls on the world: where it is now, how far along (it strikes at .8), and where it strikes */
vec3 met(int i,out float ph,out vec3 tg){float t=T*(.16+.10*RI(i,1))+RI(i,2);ph=fract(t);int c=int(floor(t));float z=(RI(i*97+c,3)-.5)*1.5,a=RI(i*97+c,4)*6.2832;tg=vec3(sqrt(max(0.,1.-z*z))*cos(a),z,sqrt(max(0.,1.-z*z))*sin(a));vec3 sd=normalize(cross(tg,vec3(.3,.9,.2)));float u=max(0.,.8-ph)/.8;return tg*(1.+u*u*2.4+u*1.1)+sd*(u*2.6);}
float R(int k){return RI(gl_VertexID,k);}
vec3 bb(float t){return t<.35?mix(vec3(1.,.42,.18),vec3(1.,.78,.5),t/.35):t<.7?mix(vec3(1.,.78,.5),vec3(1.,.97,.93),(t-.35)/.35):mix(vec3(1.,.97,.93),vec3(.55,.72,1.),(t-.7)/.3);}
void main(){vec3 p;float s=1.,l=1.;soft=0.;c=vec3(1.);
 if(uMode==0){/* the stars: thrown out from the first light. uA: x how far, y brightness, z how fast they still fly */
  float r=mix(9.,420.,pow(R(0),.55)),z=R(1)*2.-1.,a=R(2)*6.2832;if(R(7)<.42)z*=.16+.2*R(6);vec3 d=vec3(sqrt(1.-z*z)*cos(a),z,sqrt(1.-z*z)*sin(a));d=normalize(mat3(.93,.25,-.27,-.25,.97,.03,.27,.04,.96)*d);
  float e=1.-pow(1.-sat(uA.x*(1.05+.6*R(3))-.25*R(4)*(1.-uA.x)),3.);p=d*r*max(e,.0005);l=pow(R(5),7.)*9.+.35;c=bb(R(6)*.75+.25*R(3));l*=uA.y*(.72+.28*sin(T*(1.+3.*R(4))+R(2)*40.));l*=1.+8.*(1.-e)*step(.001,uA.x);s=.75+pow(R(5),9.)*1.7;s*=smoothstep(0.,.04,uA.x);}
 else if(uMode==1){/* the great spiral. uA: x how far it has gathered, y brightness, z turn; uG where, uGu uGv its plane, uB.x size */
  float u=R(0),bul=step(R(1),.22),r=bul>.5?pow(u,1.7)*.27:.12+pow(u,.72)*.95,arm=floor(R(2)*3.)/3.*6.2832+(R(7)>.75?2.1:0.),sp=.62*(1.-r*.35),n=(R(3)+R(4)+R(5)-1.5);
  float a=bul>.5?R(2)*6.2832:arm+log(r*9.+.3)*1.9+n*sp;a-=uA.z/(.35+r);n*=1.;float w=mix(3.,1.,uA.x);vec3 q=uGu*cos(a)*r*w+uGv*sin(a)*r*w+cross(uGu,uGv)*((R(4)-.5)*(bul>.5?.26*(1.-u):.028)+(1.-uA.x)*(R(5)-.5)*1.2);p=uG+q*uB.x;
  float arms=1.-min(1.,abs(n)*1.4);c=bul>.5?vec3(1.,.74,.42):mix(vec3(1.,.62,.42),vec3(.42,.62,1.),smoothstep(.12,.7,r));if(R(6)>.965&&bul<.5){c=vec3(1.,.28,.42);s=2.6;l=2.2;}
  l*=uA.y*(.35+1.0*arms)*(bul>.5?.62:1.25)*(.4+1.2*R(7));s*=.8+.7*R(6);soft=.45;}
 else if(uMode==2){/* dust falling together. uA: x gathered, y brightness, z time turned, w size of the world so far */
  float k=R(0),tc=.08+.9*pow(R(1),.8),g=sat(uA.x/tc),f=1.-pow(g,2.4),r0=1.5+pow(k,.8)*7.5,r=mix(max(uA.w*.96,.03),r0,f),a=R(2)*6.2832+uA.z*3.2/pow(r+.5,1.5)+(1.-f)*2.5,y=(R(3)-.5)*(R(4)-.5)*2.*(.26+.35*r0*.22)*f+(1.-f)*(R(3)*2.-1.)*uA.w;
  float rr=f<.02?sqrt(max(0.,r*r-y*y)):r;p=vec3(cos(a)*rr,y,sin(a)*rr);p=mat3(.96,.26,-.08,-.27,.94,-.2,.02,.21,.977)*p;
  float hot=smoothstep(3.4,.9,r);c=mix(vec3(.55,.42,.36),vec3(1.,.5,.16),hot);c=mix(c,vec3(1.,.86,.6),smoothstep(1.5,.7,r));l=(.16+1.5*hot*hot)*uA.y*(.4+1.3*R(5));if(R(6)>.985){s=3.4+3.*R(7);l*=2.6;}else s=.8+1.1*R(5);if(g>=1.)l*=exp(-(uA.x-tc)*26.);soft=.35;}
 else if(uMode==4){/* the tails of falling stones, and what their blow throws up. uA: x how many, y light */
  int m=gl_VertexID%26,j=gl_VertexID/26;float ph;vec3 tg;vec3 h=met(m,ph,tg);float q=pow(R(1),1.6);vec3 rn=vec3(R(2),R(3),R(4))-.5;
  if(ph<.8){float p1;vec3 t1;float dT=q*.55;vec3 dir=normalize(cross(tg,vec3(.3,.9,.2)))*2.6+tg*(1.1+4.8*max(0.,.8-ph)/.8);p=h+dir*dT*(.35)+rn*(.012+q*.05);l=uA.y*(1.-q)*(1.-q)*smoothstep(0.,.12,ph)*(.25+1.6*smoothstep(.25,.8,ph))*1.3;c=mix(vec3(1.,.95,.80),vec3(1.,.36,.08),sqrt(q));s=1.7*(1.-.6*q);}
  else{float w=(ph-.8)/.2;vec3 ou=normalize(tg*(.35+R(5))+rn*2.2);p=tg*1.004+ou*(1.-exp(-w*3.))*(.05+.30*R(6)*R(6));l=uA.y*pow(1.-w,2.2)*2.3*(.3+R(7));c=mix(vec3(1.,.92,.70),vec3(1.,.30,.05),sat(w*1.6));s=1.8-w;}
  l*=step(float(m)+.5,uA.x);soft=.3;}
 else{/* sparks thrown from a burning world, or motes of light rising. uA: x amount, y brightness, z time, w radius */
  float z=R(1)*2.-1.,a=R(2)*6.2832,ph=fract(uA.z*(.05+.10*R(3))+R(4));vec3 d=vec3(sqrt(1.-z*z)*cos(a),z,sqrt(1.-z*z)*sin(a));p=d*(uA.w+ph*(.10+.5*R(5)*R(5)))+cross(d,vec3(0.,1.,0.))*ph*.25;c=mix(uB.rgb,vec3(1.,.9,.7),R(6)*.4);l=uA.y*step(R(0),uA.x)*sin(ph*3.1416)*(.5+1.5*R(7));s=.7+.9*R(5);soft=.4;}
 vec3 e=p-uCam;float zf=dot(e,uF);
 /* hidden behind the globe */
 if(uB.w>0.){vec3 d=normalize(e);float b=dot(uCam,d),q=b*b-dot(uCam,uCam)+uB.w*uB.w;if(q>0.&&-b-sqrt(q)>0.&&-b-sqrt(q)<length(e)-.002)l=0.;}
 if(zf<.02||l<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
 vec2 q=vec2(dot(e,uR),dot(e,uU))/(zf*uTan);float per=uMode==0?clamp(26./zf,.55,3.2):uMode==1?clamp(uB.x*.55/zf,.5,3.):clamp(4.2/zf,.4,uMode==2?7.:3.4);
 float ps=max(1.25,s*per*uPx*1.9);l*=min(1.,pow(s*per*uPx*1.9/ps,2.));if(uMode==0)l*=clamp(1.5-zf/420.,.25,1.)*smoothstep(.2,2.5,zf);
 c*=l;gl_Position=vec4(q,0.,1.);gl_PointSize=min(ps,uPx*26.);}`,
  PTF:`#version 300 es
precision highp float;in vec3 c;in float soft;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=mix(exp(-r*4.5)*1.35,exp(-r*2.4),soft)*(1.-r);o=vec4(c*a,0.);}`,
  PLANET0:`in vec2 v;out vec4 o;
uniform vec3 uCam,uF,uR,uU,uSun;uniform vec2 uTan,uSpan;uniform sampler2D uD,uC;uniform float uHS;uniform int uSteps;
uniform vec4 uForm;/* x size, y molten, z crust relief, w glow */
uniform vec4 uWat;/* x water level 0..1, y storm, z clouds, w air */
uniform vec4 uLand;uniform vec4 uBio;/* xyz where the wave began, w how far it has come (radians) */
uniform vec4 uBolt;uniform vec4 uMisc;/* x sea ice, y ring of light at the wave of nature, z ring at the rise of land, w exposure */
vec2 mapuv(vec3 d){return vec2(.5+atan(d.x,d.z)/uSpan.x,.5-asin(clamp(d.y,-1.,1.))/uSpan.y);}
float front(vec3 d,vec4 w,float soft){if(w.w<=0.)return 0.;float a=acos(clamp(dot(d,w.xyz),-1.,1.))+(n3(d*7.)-.5)*.22;return smoothstep(w.w,w.w-soft,a);}
float ring(vec3 d,vec4 w){if(w.w<=0.||w.w>3.6)return 0.;float a=acos(clamp(dot(d,w.xyz),-1.,1.))+(n3(d*7.)-.5)*.22;return exp(-pow((a-w.w+.03)/.045,2.));}
vec4 real(vec3 d){vec2 q=mapuv(d);vec4 m=texture(uD,clamp(q,.002,.998));vec2 e=smoothstep(vec2(.0),vec2(.05),q)*smoothstep(vec2(1.),vec2(.95),q);float k=e.x*e.y;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)k=0.;m.r=mix(-1.,m.r,k);m.gba*=k;return m;}
float prim(vec3 d,int o){float a=fbm(d*2.1+3.,o),r=rid(d*3.3+11.,o);return((a-.5)*1.25+(r-.62)*.55)*uForm.z;}
/* height over the level of the sea, in radii */
float elev(vec3 d,int o){float a=prim(d,o)*.046-.0125*uWat.x*step(.001,uForm.z);float k=front(d,uLand,.42);if(k<=0.)return a;vec4 m=real(d);
 float l=m.r>0.?pow(m.r,1.25)*uHS*(1.+.0*a):m.r*.045;if(m.r>0.&&o>3)l+=(rid(d*26.,3)-.6)*.009*smoothstep(.0,.35,m.r);float over=sin(k*3.1416)*.018*smoothstep(-.1,.3,m.r);return mix(a,l+over,k);}
float clouds(vec3 d,int o){float s=sin(d.y*7.+n3(d*2.)*3.)*.05;vec3 q=vec3(d.x*cos(T*.011+s)-d.z*sin(T*.011+s),d.y,d.x*sin(T*.011+s)+d.z*cos(T*.011+s));vec3 w=vec3(n3(q*2.3),n3(q*2.3+5.),n3(q*2.3+9.))-.5;float f=fbm(q*vec3(2.6,4.2,2.6)+w*2.6,o);float belt=.06*cos(d.y*6.5);return f+belt;}
vec3 lava(float t){t=max(t,0.);return vec3(.95,.13,.018)*pow(t,1.4)*1.05+vec3(1.,.42,.07)*pow(t,3.8)*.95+vec3(1.,.85,.55)*pow(t,12.)*.8;}
void main(){vec3 rd=normalize(uF+v.x*uTan.x*uR+v.y*uTan.y*uU),ro=uCam;float sz=uForm.x;o=vec4(0.);if(sz<.002)return;ro/=sz;
 float b=dot(ro,rd),c2=dot(ro,ro),mis=c2-b*b;float Hm=mix(.030,uHS+.014,step(.001,uLand.w));vec3 col=vec3(0.);float al=0.,tSurf=1e9;vec3 P;
 float R1=1.+Hm,q=R1*R1-mis;bool hit=false;
 if(q>0.&&(b<0.||c2<R1*R1)){float t0=max(-b-sqrt(q),0.),qi=.955*.955-mis,t1=qi>0.?-b-sqrt(qi):-b+sqrt(q);
  if(uSteps>0){float dt=(t1-t0)/float(uSteps),t=t0,pt=t0;for(int i=0;i<=uSteps;i++){vec3 p=ro+rd*t;float r=length(p),h=max(elev(p/r,3),(uWat.x-1.)*.034);if(r<1.+h){hit=true;break;}pt=t;t+=dt;}
   if(hit){float a=pt,z=t;for(int i=0;i<5;i++){float m=.5*(a+z);vec3 p=ro+rd*m;float r=length(p);if(r<1.+max(elev(p/r,3),(uWat.x-1.)*.034))z=m;else a=m;}tSurf=z;}}
  else{float q1=1.-mis;if(q1>0.){hit=true;tSurf=-b-sqrt(q1);}}
  if(hit){P=ro+rd*tSurf;vec3 d=normalize(P);float px=tSurf*uTan.y*.0016,e=max(.0022,px*2.);vec3 tu=normalize(cross(vec3(0.,1.,.001),d)),tv=cross(d,tu);
   float h=elev(d,5),hx=elev(normalize(d+tu*e),5),hy=elev(normalize(d+tv*e),5);float sea=(uWat.x-1.)*.034;bool wet=uWat.x>.001&&h<sea+.0004;
   vec3 N=normalize(d-(tu*(hx-h)+tv*(hy-h))/e*.85);float kl=front(d,uLand,.42),kb=front(d,uBio,.30);vec4 m=real(d);
   float lit=dot(d,uSun),nl=dot(N,uSun);
   float g=fbm(d*19.,4),g2=n3(d*70.);
   vec3 rock=mix(vec3(.050,.043,.042),vec3(.185,.150,.125),g*.9+.25*g2);rock=mix(rock,vec3(.24,.17,.12),smoothstep(.50,.72,n3(d*5.+2.))*.5);rock*=.75+.6*smoothstep(-.02,.05,h);
   vec3 al1=rock;
   if(kl>0.&&m.r>-.02){vec3 mc=texture(uC,mapuv(d)).rgb;mc=pow(mc,vec3(2.2));float lum=dot(mc,vec3(.3,.6,.1));vec3 bare=mix(vec3(.105,.082,.068),vec3(.27,.22,.175),smoothstep(.0,.6,m.r))*(.35+1.35*g);
     mc*=mix(1.,.62,m.a*.8);mc=mix(vec3(lum),mc,1.06);al1=mix(mix(rock,bare,kl),mc*.92,kb*kl);}
   float cs=0.;if(uWat.z>.01)cs=smoothstep(.60-.24*uWat.z,.86-.18*uWat.z,clouds(normalize(d+uSun*.035),4));
   float sh=1.-cs*.62*uWat.z;float day=smoothstep(-.10,.22,lit);vec3 sunc=mix(vec3(1.7,.62,.22),vec3(1.55,1.42,1.25),smoothstep(-.02,.38,lit))*uMisc.w;
   vec3 amb=vec3(.030,.045,.085)*(.35+.9*day)*(.35+uWat.w);
   if(wet){float dep=sat((sea-h)*32.);vec3 shal=mix(vec3(.02,.10,.115),vec3(.03,.30,.30),kb),deep=mix(vec3(.006,.022,.042),vec3(.004,.034,.095),max(kb,kl*.5));vec3 wc=mix(shal,deep,smoothstep(.0,.75,dep));
     float cw=n3(d*160.+T*.35)-.5,cw2=n3(d*160.+40.-T*.3)-.5;vec3 Nw=normalize(d+(tu*cw+tv*cw2)*.05*smoothstep(4.,1.2,tSurf));vec3 H=normalize(uSun-rd);float fr=.02+.98*pow(1.-sat(dot(-rd,Nw)),5.);
     float sp=pow(sat(dot(Nw,H)),700.)*1.15+pow(sat(dot(Nw,H)),90.)*.10;col=wc*(max(dot(Nw,uSun),0.)*sunc*sh+amb*1.6)+sp*sunc*sh*day+fr*vec3(.10,.17,.28)*day*uWat.w;
     float ice=uMisc.x*smoothstep(.80,.93,abs(d.y)+(g-.5)*.22);col=mix(col,vec3(.72,.80,.88)*(max(nl,0.)*sunc*sh+amb),ice);
     float foam=smoothstep(.0035,.0,sea-h)*(.35+.65*n3(d*90.+T*.5))*(1.-uForm.y);col+=foam*.42*(max(lit,0.)*sunc+amb)*step(.5,uWat.x);}
   else{float w2=sat(nl*1.05+.04);col=al1*(w2*sunc*sh+amb*(1.+.6*day));
     col+=al1*vec3(.05,.06,.08)*pow(sat(1.-dot(-rd,d)),3.)*day;}
   /* fire under the crust */
   float mo=uForm.y;if(mo>.001){float fl=fbm(d*3.2+vec3(T*.035,T*.02,-T*.03)+.7*vec3(n3(d*5.+T*.05)),5),cr=rid(d*4.6+vec3(0.,T*.012,0.),4);float pool=smoothstep(.64-.27*mo,.92-.20*mo,fl+(1.-smoothstep(-.03,.03,h))*.17);float vein=pow(smoothstep(.80-.10*mo,.985,cr),2.)*smoothstep(.0,.25,mo);
     float plates=smoothstep(.50,.66,fbm(d*6.+vec3(T*.02)+n3(d*3.),5));float tt=max(pool*(.40+.85*fl),vein*.95)*smoothstep(.0,.35,mo);tt*=1.-.62*plates*(1.-vein);tt*=.78+.44*rid(d*15.+T*.03,3);col=mix(col,col*.25,mo*.6)+lava(tt)*(.55+.45*mo)*(1.-sat(uWat.x*1.4-.2)*.9);}
   if(kl>0.&&m.b>.02)col+=lava(m.b*1.0)*kl*.9*smoothstep(.12,.5,m.b)*(.7+.3*sin(T*2.+m.r*30.));
   col+=vec3(1.,.72,.34)*ring(d,uLand)*uMisc.z*1.7*(.35+.65*g)+mix(vec3(1.,.80,.38),vec3(.45,1.,.42),.45)*ring(d,uBio)*uMisc.y*1.6*(.35+.8*g);
   al=1.;}}
 /* clouds */
 if(uWat.z>.01){float R2=1.041,qc=R2*R2-mis;if(qc>0.){float tc=-b-sqrt(qc);if(tc>0.&&tc<tSurf){vec3 d=normalize(ro+rd*tc);float f=clouds(d,6),lo=.60-.24*uWat.z,hi=.86-.18*uWat.z,cv=smoothstep(lo,hi,f);
   if(cv>.003){float f2=clouds(normalize(d+uSun*.022),5),sd=sat(.62+(f-f2)*4.2-cv*.10);float lit=dot(d,uSun),day=smoothstep(-.12,.25,lit);vec3 sunc=mix(vec3(1.6,.60,.28),vec3(1.38,1.32,1.24),smoothstep(.0,.36,lit))*uMisc.w;float st=uWat.y;
    vec3 cc=mix(vec3(.92),vec3(.085,.10,.135),st*.92)*sd*max(day,.0)*sunc*max(lit+.22,0.)+vec3(.030,.045,.085)*(.4+day);
    if(uBolt.w>0.){float bd=acos(clamp(dot(d,uBolt.xyz),-1.,1.));cc+=vec3(.62,.74,1.)*uBolt.w*exp(-bd*bd*42.)*(.25+f*1.4);}
    float edge=smoothstep(.0,.16,sqrt(qc));float a=cv*mix(.92,.97,st)*edge;col=mix(col,cc,a);al=max(al,a);}}}}
 /* the air: light scattered along the way through it */
 if(uWat.w>.01){float Ra=1.105,qa=Ra*Ra-mis;if(qa>0.){float ta=max(-b-sqrt(qa),0.),tb=min(-b+sqrt(qa),tSurf);if(tb>ta){const int M=8;float ds=(tb-ta)/float(M),od=0.;vec3 sc=vec3(0.);float mu=dot(rd,uSun),ray=.75*(1.+mu*mu),mie=.0597*(1.-.76*.76)/pow(1.+.76*.76-2.*.76*mu,1.5)*12.;
    const vec3 be=vec3(5.2,12.6,30.);for(int i=0;i<M;i++){vec3 p=ro+rd*(ta+(float(i)+.5)*ds);float r=length(p),de=exp(-(r-1.)/.022)*ds;od+=de;float su=dot(p/r,uSun),ch=1./(max(su,0.)+.15*pow(max(1.65-acos(clamp(su,-1.,1.)),.02),-1.253)*.10+.03);float shd=smoothstep(-.24,.06,su);vec3 at=exp(-be*(od*.5+min(ch,30.)*.022*exp(-(r-1.)/.022)*.42)*.62);sc+=de*at*shd;}
    vec3 air=sc*(be*ray*.105+vec3(1.,.86,.66)*mie*.62)*uWat.w*uMisc.w*1.15;col=col*exp(-be*od*.030*uWat.w)+air;al=max(al,sat(dot(air,vec3(.6))));}}}
 /* the glow of a burning world */
 if(uForm.w>.001){float r=sqrt(max(mis,0.)),z=b<0.?1.:0.;col+=vec3(1.,.34,.08)*uForm.w*z*(hit?pow(1.-sat(dot(-rd,normalize(P))),2.5)*.5:exp(-(r-1.)*9.)*.62);}
 o=vec4(col,al);}`,
  PLANET:`in vec2 v;out vec4 o;
uniform vec3 uCam,uF,uR,uU,uSun;uniform vec2 uTan,uSpan;uniform sampler2D uE,uC;uniform samplerCube uK;uniform float uHS;uniform int uSteps;uniform vec3 uLod;/* pixels to texels: the cube, the map, the colours */
uniform vec4 uForm;/* x size, y molten, z crust relief, w glow */
uniform vec4 uWat;/* x water level 0..1, y storm, z clouds, w air */
uniform vec4 uLand;uniform vec4 uBio;/* xyz where the wave began, w how far it has come (radians) */
uniform vec4 uBolt;uniform vec4 uMisc;/* x sea ice, y ring of light at the wave of nature, z ring at the rise of land, w exposure */
uniform vec4 uHit;uniform vec2 uHk;/* where the great blow fell, how far its wave has run; its heat, its scar */
float LK=0.,LM=0.,LC=0.;
vec2 mapuv(vec3 d){return vec2(.5+atan(d.x,d.z)/uSpan.x,.5-asin(clamp(d.y,-1.,1.))/uSpan.y);}
float front(vec3 d,vec4 w,float soft){if(w.w<=0.)return 0.;if(w.w>4.)return 1.;float a=acos(clamp(dot(d,w.xyz),-1.,1.))+(n3(d*7.)-.5)*.22;return smoothstep(w.w,w.w-soft,a);}
float ring(vec3 d,vec4 w){if(w.w<=0.||w.w>3.6)return 0.;float a=acos(clamp(dot(d,w.xyz),-1.,1.))+(n3(d*7.)-.5)*.22;return exp(-pow((a-w.w+.03)/.045,2.));}
vec4 real(vec3 d){vec2 q=mapuv(d);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(-1.,0.,0.,0.);vec4 m=textureLod(uE,q,LM);vec2 e=smoothstep(vec2(.0),vec2(.05),q)*smoothstep(vec2(1.),vec2(.95),q);float k=e.x*e.y;m.r=mix(-1.,m.r,k);m.gba*=k;return m;}
/* height over the level of the sea, in radii */
float elev(vec3 d){float a=textureLod(uK,d,LK).r*uForm.z*.050-.0170*uWat.x*step(.001,uForm.z);if(uHk.y>.001){float w=acos(clamp(dot(d,uHit.xyz),-1.,1.));a+=uHk.y*(-.030*smoothstep(.34,.10,w)+.013*exp(-pow((w-.37)/.06,2.)));}float k=front(d,uLand,.42);if(k<=0.)return a;vec4 m=real(d);
 float l=m.r>0.?pow(m.r,1.18)*uHS:m.r*.045;if(m.r>0.)l+=(textureLod(uK,d,LK).b-.6)*(.0028*smoothstep(.0,.06,m.r)+.011*smoothstep(.02,.5,m.r));float over=sin(k*3.1416)*.018*smoothstep(-.1,.3,m.r);return mix(a,l+over,k);}
vec3 wind(vec3 d,float a){float c=cos(a),s=sin(a);return vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c);}
float clouds(vec3 d,float fine){float f=textureLod(uK,wind(d,T*.012),LK).g,g=textureLod(uK,wind(d.yxz*vec3(1.,-1.,1.),1.3-T*.007),LK+.5).g;f=mix(f,max(f,g-.05),.45)+.05*cos(d.y*6.5);if(fine>0.){vec3 q=wind(d,T*.012);f+=fine*((n3(q*41.)-.5)*.095+(n3(q*97.+3.)-.5)*.060+(n3(q*210.)-.5)*.030);}return f;}
vec3 lava(float t){t=max(t,0.);return vec3(.95,.13,.018)*pow(t,1.4)*1.05+vec3(1.,.42,.07)*pow(t,3.8)*.95+vec3(1.,.85,.55)*pow(t,12.)*.8;}
void main(){vec3 rd=normalize(uF+v.x*uTan.x*uR+v.y*uTan.y*uU),ro=uCam;float sz=uForm.x;o=vec4(0.);if(sz<.002)return;ro/=sz;
 float b=dot(ro,rd),c2=dot(ro,ro),mis=c2-b*b;float Hm=mix(.034,uHS+.020,step(.001,uLand.w));vec3 col=vec3(0.);float al=0.,tSurf=1e9;vec3 P;
 float R1=1.+Hm,q=R1*R1-mis;bool hit=false;
 if(q>0.&&(b<0.||c2<R1*R1)){float t0=max(-b-sqrt(q),0.),qi=.955*.955-mis,t1=qi>0.?-b-sqrt(qi):-b+sqrt(q);float px0=max(t0,.05)*uTan.y;LK=max(0.,log2(px0*uLod.x));LM=max(0.,log2(px0*uLod.y));LC=max(0.,log2(px0*uLod.z));float sea0=(uWat.x-1.)*.034;
  if(uSteps>0){float dt=(t1-t0)/float(uSteps),t=t0,pt=t0;for(int i=0;i<=uSteps+12;i++){vec3 p=ro+rd*t;float r=length(p),h=max(elev(p/r),sea0);if(r<1.+h){hit=true;break;}pt=t;t+=clamp((r-1.-h)*.75,dt*.45,dt*2.2);if(t>t1+dt)break;}
   if(hit){float a=pt,z=t;for(int i=0;i<6;i++){float m=.5*(a+z);vec3 p=ro+rd*m;float r=length(p);if(r<1.+max(elev(p/r),sea0))z=m;else a=m;}tSurf=z;}}
  else{float q1=1.-mis;if(q1>0.){hit=true;tSurf=-b-sqrt(q1);}}
  if(hit){P=ro+rd*tSurf;vec3 d=normalize(P);float px=tSurf*uTan.y*.0013,e=max(.0016,px*1.6);vec3 tu=normalize(cross(vec3(0.,1.,.001),d)),tv=cross(d,tu);
   float h=elev(d),hx=elev(normalize(d+tu*e)),hy=elev(normalize(d+tv*e));bool wet=uWat.x>.001&&h<sea0+.00025;
   vec3 N=normalize(d-(tu*(hx-h)+tv*(hy-h))/e*1.0);float kl=front(d,uLand,.42),kb=front(d,uBio,.30);vec4 m=real(d);
   float lit=dot(d,uSun),nl=dot(N,uSun);vec4 K=textureLod(uK,d,LK);
   float g=K.a,g2=n3(d*150.)*.6+n3(d*330.)*.4;
   vec3 rock=mix(vec3(.052,.045,.043),vec3(.205,.165,.135),g*.85+.30*g2);rock=mix(rock,vec3(.27,.175,.115),smoothstep(.50,.72,n3(d*5.+2.))*.55);rock=mix(rock,vec3(.30,.285,.27),smoothstep(.55,.85,K.b)*.35);rock*=.70+.75*smoothstep(-.02,.045,h);
   vec3 al1=rock;
   if(kl>0.&&m.r>-.05){vec3 mc=textureLod(uC,mapuv(d),LC).rgb;mc=pow(mc,vec3(2.2));mc=mix(mc,vec3(.022,.105,.165),.8*smoothstep(.03,.16,min(mc.g,mc.b)-mc.r));float lum=dot(mc,vec3(.3,.6,.1));vec3 bare=mix(vec3(.115,.088,.070),vec3(.30,.245,.195),smoothstep(.0,.6,m.r))*(.40+1.25*g)*(.8+.4*g2);bare=mix(bare,vec3(.33,.30,.27)*(.6+.8*K.b),smoothstep(.45,.9,m.r)*.7);
     mc=mix(mc,vec3(lum),.14);mc*=mix(1.,.55,m.a*.85)*(.78+.44*g2);al1=mix(mix(rock,bare,kl),mc*.74/(1.+.55*dot(mc,vec3(.33))),kb*kl);}
   float cs=0.;if(uWat.z>.01)cs=smoothstep(.58-.23*uWat.z,.80-.16*uWat.z,clouds(normalize(d+uSun*.032),0.));
   /* mountains throw shadows when the sun is low */
   float sd=1.;if(!wet&&uSteps>16&&lit>-.05&&lit<.75){for(int i=1;i<=7;i++){float s=.0045*float(i)*(1.+.22*float(i));vec3 p=P+uSun*s;float r=length(p);sd=min(sd,1.-smoothstep(.0,.0045,elev(p/r)-(r-1.)-.0010));}}
   float sh=(1.-cs*.66*uWat.z)*mix(.12,1.,sd);float day=smoothstep(-.10,.22,lit);vec3 sunc=mix(vec3(1.75,.62,.22),vec3(1.58,1.45,1.27),smoothstep(-.02,.38,lit))*uMisc.w;
   vec3 amb=vec3(.036,.052,.092)*(.35+.9*day)*(.40+uWat.w);
   if(wet){float dp=kl>.5?sat(-m.r*2.6):sat((sea0-h)*32.);vec3 shal=mix(vec3(.02,.10,.12),vec3(.022,.150,.185),kb),deep=mix(vec3(.005,.020,.042),vec3(.004,.028,.082),max(kb,kl*.5));vec3 wc=mix(shal,deep,smoothstep(.0,.42,dp));wc*=.86+.28*n3(d*9.);
     float cw=n3(d*160.+T*.35)-.5,cw2=n3(d*160.+40.-T*.3)-.5,cx=n3(d*420.-T*.6)-.5;vec3 Nw=normalize(d+(tu*(cw+cx*.6)+tv*(cw2-cx*.6))*.055*smoothstep(4.,1.2,tSurf));vec3 H=normalize(uSun-rd);float fr=.02+.98*pow(1.-sat(dot(-rd,Nw)),5.);
     float sp=pow(sat(dot(Nw,H)),620.)*1.5+pow(sat(dot(Nw,H)),70.)*.07;col=wc*(max(dot(Nw,uSun),0.)*sunc*sh+amb*1.6)+sp*sunc*sh*day+fr*vec3(.11,.18,.30)*day*uWat.w;
     float ice=uMisc.x*smoothstep(.80,.93,abs(d.y)+(g-.5)*.22);col=mix(col,vec3(.72,.80,.88)*(.8+.3*g2)*(max(nl,0.)*sunc*sh+amb),ice);
     float foam=smoothstep(.0030,.0,sea0-h)*(.30+.70*n3(d*120.+T*.5))*(1.-uForm.y);col+=foam*.34*(max(lit,0.)*sunc+amb)*step(.5,uWat.x);}
   else{float w2=sat(nl*1.08+.03);col=al1*(w2*sunc*sh+amb*(1.+.6*day));
     col+=al1*vec3(.05,.06,.08)*pow(sat(1.-dot(-rd,d)),3.)*day;float sn=uMisc.x*smoothstep(.84,.94,abs(d.y)+(g-.5)*.2);col=mix(col,vec3(.80,.86,.92)*(w2*sunc*sh+amb),sn*.8);}
   /* fire under the crust */
   float mo=uForm.y,ht=0.;if(uHk.x>.001){float w=acos(clamp(dot(d,uHit.xyz),-1.,1.))+(n3(d*9.)-.5)*.16+(n3(d*31.)-.5)*.05;ht=uHk.x*(exp(-pow((w-uHit.w)/(.035+.03*uHit.w),2.))*.85+smoothstep(uHit.w,uHit.w*.3,w)*.40+exp(-w*w*30.)*.5);mo=max(mo,ht*.8);}
   if(mo>.001){float fl=fbm(d*3.2+vec3(T*.035,T*.02,-T*.03)+.7*vec3(n3(d*5.+T*.05)),5),cr=rid(d*4.6+vec3(0.,T*.012,0.),5);float low=1.-smoothstep(-.022,.022,h);float pool=smoothstep(.66-.24*mo,.95-.18*mo,fl+low*.22);float vein=pow(smoothstep(.80-.10*mo,.985,cr),2.)*smoothstep(.0,.25,mo);
     float plates=smoothstep(.47,.64,fbm(d*6.+vec3(T*.02)+n3(d*3.),5)),fine=rid(d*21.+T*.02,4);float tt=max(pool*(.34+.78*fl),vein*.95)*smoothstep(.0,.35,mo);tt*=1.-.70*plates*(1.-vein);tt*=.66+.62*fine;tt=tt/(1.+max(0.,tt-.72)*.9)+ht*(.25+.55*fine);col=mix(col,col*.25,mo*.6)+lava(tt)*(.55+.40*mo)*(1.-sat(uWat.x*1.4-.2)*.9);}
   if(kl>0.&&m.b>.02)col+=lava(m.b*(.35+.75*rid(d*60.+T*.02,4)))*kl*.62*smoothstep(.30,.75,m.b)*(.7+.3*sin(T*2.+m.r*30.));
   col+=vec3(1.,.72,.34)*ring(d,uLand)*uMisc.z*1.7*(.35+.65*g)+mix(vec3(1.,.80,.38),vec3(.45,1.,.42),.45)*ring(d,uBio)*uMisc.y*1.6*(.35+.8*g);
   al=1.;}}
 /* clouds: two sheets, the upper lit through the lower */
 if(uWat.z>.01)for(int L=0;L<2;L++){float hh=L==0?1.026:1.037,qc=hh*hh-mis;if(qc<=0.)continue;float tc=-b-sqrt(qc);if(tc<=0.||tc>=tSurf)continue;vec3 d=normalize(ro+rd*tc);float px0=tc*uTan.y;LK=max(0.,log2(px0*uLod.x));float near=smoothstep(7.,1.6,tc);float f=clouds(d,near)-(L==1?.045:0.),lo=.58-.23*uWat.z,hi=.80-.16*uWat.z,cv=smoothstep(lo,hi,f);
   if(cv<.003)continue;float f2=clouds(normalize(d+uSun*.018),near*.6),sd=sat(.66+(f-f2)*4.6-cv*.10);float lit=dot(d,uSun),day=smoothstep(-.12,.25,lit);vec3 sunc=mix(vec3(1.6,.58,.26),vec3(1.42,1.36,1.27),smoothstep(.0,.36,lit))*uMisc.w;float st=uWat.y;
    vec3 cc=mix(vec3(.80),vec3(.15,.17,.215),st*.82)*mix(sd,1.,.12)*max(day,.0)*sunc*max(lit+.24,0.)+vec3(.034,.050,.092)*(.5+day*(1.+st));
    if(uBolt.w>0.){float bd=acos(clamp(dot(d,uBolt.xyz),-1.,1.));cc+=vec3(.62,.74,1.)*uBolt.w*(exp(-bd*bd*42.)*(.25+f*1.4)+exp(-bd*bd*9.)*.16);}
    float edge=smoothstep(.0,.16,sqrt(qc));float a=cv*(L==0?mix(.88,.95,st):.62)*edge;col=mix(col,cc,a);al=max(al,a);}
 /* light of the poles on the night side */
 if(uMisc.x>.01){float qa=1.055*1.055-mis;if(qa>0.){float ta=-b-sqrt(qa);if(ta>0.&&ta<tSurf){vec3 d=normalize(ro+rd*ta);float lat=abs(d.y)+(n3(d*4.+T*.05)-.5)*.13,bd=exp(-pow((lat-.875)/.028,2.)),ni=smoothstep(.12,-.22,dot(d,uSun));if(bd*ni>.004){float cu=pow(n3(vec3(atan(d.x,d.z)*13.,T*.25,lat*3.)),1.7)*(.5+n3(vec3(atan(d.x,d.z)*37.,T*.7,1.)));col+=mix(vec3(.12,.95,.45),vec3(.55,.25,.95),smoothstep(.86,.92,lat))*bd*ni*cu*.50*uMisc.x;}}}}
 /* the air: light scattered along the way through it */
 if(uWat.w>.01){float Ra=1.105,qa=Ra*Ra-mis;if(qa>0.){float ta=max(-b-sqrt(qa),0.),tb=min(-b+sqrt(qa),tSurf);if(tb>ta){const int M=9;float ds=(tb-ta)/float(M),od=0.;vec3 sc=vec3(0.);float mu=dot(rd,uSun),ray=.75*(1.+mu*mu),mie=.0597*(1.-.76*.76)/pow(1.+.76*.76-2.*.76*mu,1.5)*12.;
    const vec3 be=vec3(5.2,12.6,30.);for(int i=0;i<M;i++){vec3 p=ro+rd*(ta+(float(i)+.5)*ds);float r=length(p),de=exp(-(r-1.)/.022)*ds;od+=de;float su=dot(p/r,uSun),ch=1./(max(su,0.)+.15*pow(max(1.65-acos(clamp(su,-1.,1.)),.02),-1.253)*.10+.03);float shd=smoothstep(-.24,.06,su);vec3 at=exp(-be*(od*.5+min(ch,30.)*.022*exp(-(r-1.)/.022)*.42)*.62);sc+=de*at*shd;}
    vec3 air=sc*(be*ray*.105+vec3(1.,.86,.66)*mie*.62)*uWat.w*uMisc.w*1.15;col=col*exp(-be*od*.030*uWat.w)+air;al=max(al,sat(dot(air,vec3(.6))));}}}
 /* the glow of a burning world */
 if(uForm.w>.001){float r=sqrt(max(mis,0.)),z=b<0.?1.:0.;col+=vec3(1.,.34,.08)*uForm.w*z*(hit?pow(1.-sat(dot(-rd,normalize(P))),2.5)*.42:exp(-(r-1.)*9.)*.55);}
 o=vec4(col,al);}`,
  /* ---------- what is worked out once and kept: the body of any young world, on the six faces of a cube ----------
     r how high the first crust stands (with its craters), g the clouds (with their storms, wound up), b ridges, a the tone of the rock */
  BAKE:`in vec2 v;out vec4 o;uniform int uFace;
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float crat(vec3 p){vec3 i=floor(p),f=p-i;float s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),h=h3(i+g+50.);if(h.z<.42)continue;float R=.14+.40*h.x*h.x,r=length(g+.15+.7*h.yzx-f)/R;if(r<1.9)s+=R*((r<1.?(r*r-1.)*.95:0.)+exp(-pow((r-1.02)/.17,2.))*.42+.10*exp(-(r-1.)*3.)*step(1.,r));}return s;}
vec3 turn(vec3 q,vec3 c,float a){float k=cos(a),s=sin(a);return q*k+cross(c,q)*s+c*dot(c,q)*(1.-k);}
void main(){vec3 d=uFace==0?vec3(1.,-v.y,-v.x):uFace==1?vec3(-1.,-v.y,v.x):uFace==2?vec3(v.x,1.,v.y):uFace==3?vec3(v.x,-1.,-v.y):uFace==4?vec3(v.x,-v.y,1.):vec3(-v.x,-v.y,-1.);d=normalize(d);
 float a=(fbm(d*2.1+3.,6)-.5)*1.25+(rid(d*3.3+11.,6)-.62)*.55;a+=crat(d*3.1)*.42+crat(d*7.3+4.)*.20+crat(d*17.+9.)*.085;
 /* storms: the air is wound up round eight places */
 vec3 q=d;float eye=0.;for(int i=0;i<9;i++){vec3 h=h3(vec3(float(i)*3.7+2.,8.,1.));float z=(h.x*2.-1.)*.72,an=h.y*6.2832;vec3 c=vec3(sqrt(1.-z*z)*cos(an),z,sqrt(1.-z*z)*sin(an));float w=exp(-(1.-dot(q,c))*(26.+60.*h.z));eye+=w*w*.17-exp(-(1.-dot(q,c))*2600.)*.3;q=turn(q,c,w*(2.6+1.5*h.z)*sign(z)+(n3(d*9.+3.)-.5)*.10*w);}
 vec3 w=vec3(fbm(q*2.1,3),fbm(q*2.1+5.,3),fbm(q*2.1+9.,3))-.5;float cl=fbm(q*vec3(2.9,4.3,2.9)+w*2.9,7)*.74+.26*rid(q*vec3(5.5,7.,5.5)+w*4.,6)+eye-.045;
 o=vec4(a,cl,rid(d*24.,5),fbm(d*19.,5));}`,
  /* the map of the world just made, seen from space: coasts and mountains worked finer than the squares it was made of */
  FINE:`in vec2 v;out vec4 o;uniform sampler2D uD;uniform float uSize;
vec4 bic(vec2 u){vec2 q=u*uSize-.5,f=fract(q);q-=f;vec2 a=f*f*f,b=1.+3.*f+3.*f*f-3.*a,c=4.-6.*f*f+3.*a,d=(1.-f)*(1.-f)*(1.-f);vec2 g0=d+c,g1=b+a,h0=q-.5+c/g0,h1=q+1.5+a/g1;h0/=uSize;h1/=uSize;return(textureLod(uD,h0,0.)*g0.x*g0.y+textureLod(uD,vec2(h1.x,h0.y),0.)*g1.x*g0.y+textureLod(uD,vec2(h0.x,h1.y),0.)*g0.x*g1.y+textureLod(uD,h1,0.)*g1.x*g1.y)/36.;}
void main(){vec2 u=v*.5+.5;vec2 w=vec2(fbm(vec3(u*41.,1.5),5),fbm(vec3(u*41.,17.5),5))-.5;vec2 w2=vec2(n3(vec3(u*310.,3.)),n3(vec3(u*310.,13.)))-.5;vec4 m=bic(u+w*.0135+w2*.0011);float h=m.r;
 if(h>0.){float r=rid(vec3(u*34.+w*2.,4.),6),r2=rid(vec3(u*105.,9.),4),hi=smoothstep(.03,.55,h);h+=((r-.60)*.42+(r2-.6)*.13)*hi*(.35+h);h=max(h,.004);}o=vec4(h,m.gba);}`,
  /* the disc of dust a world is born from; later the ring of splinters that becomes its moon */
  DISC:`in vec2 v;out vec4 o;uniform vec3 uCam,uF,uR,uU;uniform vec2 uTan;uniform vec4 uDs;/* inner, outer, light, how far turned */uniform vec4 uDn;/* the way it faces, the size of what hides it */uniform vec3 uDc;uniform float uHeat;
void main(){vec3 rd=normalize(uF+v.x*uTan.x*uR+v.y*uTan.y*uU);float dn=dot(rd,uDn.xyz);o=vec4(0.);if(abs(dn)<.0008)return;float t=-dot(uCam,uDn.xyz)/dn;if(t<=0.)return;float b=dot(uCam,rd),q=b*b-dot(uCam,uCam)+uDn.w*uDn.w;if(q>0.&&-b-sqrt(q)>0.&&-b-sqrt(q)<t)return;
 vec3 P=uCam+rd*t,ax=normalize(cross(uDn.xyz,vec3(.13,.05,1.))),ay=cross(uDn.xyz,ax);float r=length(P),e=smoothstep(uDs.x,uDs.x*1.35,r)*smoothstep(uDs.y,uDs.y*.52,r);if(e<=0.)return;
 float a=atan(dot(P,ay),dot(P,ax))+uDs.w/pow(r+.3,1.5);vec2 c=vec2(cos(a),sin(a));float n=fbm(vec3(c*r*1.05,r*.6),6),st=fbm(vec3(r*7.5,c*1.3),4),fi=rid(vec3(c*r*2.6,3.+r*2.),5);float d=pow(smoothstep(.30,.78,n*.62+st*.42),1.5)*e;d*=.45+1.3*smoothstep(.45,.9,fi);
 d*=mix(1.,.25+1.5*smoothstep(.42,.62,fbm(vec3(c*r*3.4,9.),4)),step(1.,uDs.x));float h=exp(-(r-uDs.x)*1.05/max(.3,uDs.x*1.2))*uHeat;vec3 col=mix(uDc*vec3(.55,.42,.40),uDc*1.6,sat(h*1.4));col+=vec3(1.,.80,.50)*pow(sat(h),3.)*1.6;float od=1.-exp(-d*1.6/max(abs(dn),.16));od*=smoothstep(.15,.9,t);o=vec4(col*od*uDs.z*(.16+1.7*h+.10*st),od*.72*min(1.,uDs.z*1.4));}`,
  /* solid bodies: rock hewn from a ball of triangles. uMode 0 the swarm round a world being born, 1 one body, 2 what falls on it */
  BV:`layout(location=0)in vec3 p0;uniform vec3 uCam,uF,uR,uU;uniform vec2 uTan;uniform int uMode;uniform vec4 uA,uB;out vec3 wp,nn,ob;flat out vec4 inf;
uint h1(uint x){x=x*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return(x>>22u)^x;}
float RI(int i,int k){return float(h1(uint(i)*8u+uint(k)))/4294967295.;}
/* a stone that falls on the world: where it is now, how far along (it strikes at .8), and where it strikes */
vec3 met(int i,out float ph,out vec3 tg){float t=T*(.16+.10*RI(i,1))+RI(i,2);ph=fract(t);int c=int(floor(t));float z=(RI(i*97+c,3)-.5)*1.5,a=RI(i*97+c,4)*6.2832;tg=vec3(sqrt(max(0.,1.-z*z))*cos(a),z,sqrt(max(0.,1.-z*z))*sin(a));vec3 sd=normalize(cross(tg,vec3(.3,.9,.2)));float u=max(0.,.8-ph)/.8;return tg*(1.+u*u*2.4+u*1.1)+sd*(u*2.6);}
float R(int k){return RI(gl_InstanceID,k);}
vec3 hv(float a){return fract(sin(vec3(a*12.9898,a*78.233,a*37.719)+vec3(.3,1.1,2.7))*43758.5453);}
vec3 hew(vec3 p,float sd,float k){if(k<.01)return p;for(int i=0;i<8;i++){vec3 n=normalize(hv(sd+float(i)*1.37)-.5);float h=.52+.34*hv(sd+float(i)*2.11).x,q=dot(p,n);if(q>h)p-=n*(q-h)*.93;}vec3 d=normalize(p);p*=1.+((n3(d*1.9+sd*3.)-.5)*.42+(n3(d*4.6+sd)-.5)*.17)*k;return p*mix(vec3(1.),vec3(1.12,.86,.74),k);}
mat3 spin(vec3 a,float t){float c=cos(t),s=sin(t);vec3 x=a*(1.-c);return mat3(c+x.x*a.x,x.x*a.y+a.z*s,x.x*a.z-a.y*s,x.y*a.x-a.z*s,c+x.y*a.y,x.y*a.z+a.x*s,x.z*a.x+a.y*s,x.z*a.y-a.x*s,c+x.z*a.z);}
void main(){vec3 c;float s,heat=0.,sd=float(gl_InstanceID)*.731+uB.w,k=1.;vec3 ax=normalize(hv(sd+9.)-.5);float an=T*(.2+1.1*hv(sd+3.).x);
 if(uMode==0){/* uA: x gathered, y how many still show, z time turned, w size of the world so far */float tc=.22+.80*pow(R(1),.8),g=sat(uA.x/tc),f=1.-pow(g,2.4),r0=1.7+pow(R(0),.75)*7.4,r=mix(max(uA.w*.9,.03),r0,f),a=R(2)*6.2832+uA.z*3.2/pow(r+.5,1.5)+(1.-f)*2.5,y=(R(3)-.5)*(R(4)-.2)*1.6*(.14+.05*r0)*f;
  c=mat3(.96,.26,-.08,-.27,.94,-.2,.02,.21,.977)*vec3(cos(a)*r,y,sin(a)*r);s=(.016+.026*R(5)+.15*pow(R(6),9.))*smoothstep(0.,.05,f)*uA.y;heat=smoothstep(2.6,.9,r)*(1.-.6*step(.999,f));}
 else if(uMode==1){c=uA.xyz;s=uA.w;an=uB.x;heat=uB.y;k=uB.z;}
 else{float ph;vec3 tg;c=met(gl_InstanceID,ph,tg);s=(.010+.022*R(5))*step(ph,.80)*uA.y;heat=smoothstep(.45,.8,ph);}
 mat3 M=spin(ax,an);vec3 u=normalize(cross(p0,vec3(.31,.9,.27))),w=cross(p0,u);float e=.045;vec3 h0=hew(p0,sd,k),h1=hew(normalize(p0+u*e),sd,k),h2=hew(normalize(p0+w*e),sd,k);vec3 n=cross(h1-h0,h2-h0);if(dot(n,p0)<0.)n=-n;nn=M*normalize(n);ob=p0;wp=c+M*h0*s;inf=vec4(heat,sd,s,k);
 vec3 q=wp-uCam;float z=dot(q,uF);gl_Position=s<=0.?vec4(2.,2.,2.,1.):vec4(dot(q,uR)/uTan.x,dot(q,uU)/uTan.y,z*1.0002-.02,z);}`,
  BF:`in vec3 wp,nn,ob;flat in vec4 inf;out vec4 o;uniform samplerCube uK;uniform vec3 uCam,uSun;uniform vec4 uKey;/* colour of the light, w: 1 it stands in the middle */uniform vec4 uAmb;/* w: size of the globe that may hide it */uniform float uFade1;
vec3 lava(float t){t=max(t,0.);return vec3(.95,.13,.018)*pow(t,1.4)*1.05+vec3(1.,.42,.07)*pow(t,3.8)*.95+vec3(1.,.85,.55)*pow(t,12.)*.8;}
void main(){vec3 e=wp-uCam,rd=normalize(e);float b=dot(uCam,rd),q=b*b-dot(uCam,uCam)+uAmb.w*uAmb.w;if(uAmb.w>0.&&q>0.&&-b-sqrt(q)>0.&&-b-sqrt(q)<length(e))discard;
 vec3 N=normalize(nn),d=normalize(ob);float sd=inf.y,tone;vec3 al;
 if(inf.w<.5){/* the moon: grey, cratered, with dark seas */vec3 tu=normalize(cross(vec3(0.,1.,.01),d)),tv=cross(d,tu);float ee=.006,h=textureLod(uK,d,0.).r,hx=textureLod(uK,normalize(d+tu*ee),0.).r,hy=textureLod(uK,normalize(d+tv*ee),0.).r;N=normalize(N-(tu*(hx-h)+tv*(hy-h))/ee*.075);tone=textureLod(uK,d,0.).a;float ma=smoothstep(.50,.62,fbm(d*1.7+2.,4));al=mix(vec3(.40,.39,.375),vec3(.15,.15,.16),ma)*(.55+.9*tone);}
 else{vec3 p=ob*4.2+sd;float g=.09;vec3 gr=vec3(n3(p+vec3(g,0,0))-n3(p-vec3(g,0,0)),n3(p+vec3(0,g,0))-n3(p-vec3(0,g,0)),n3(p+vec3(0,0,g))-n3(p-vec3(0,0,g)));vec3 p2=ob*13.+sd;vec3 g2=vec3(n3(p2+vec3(g,0,0))-n3(p2-vec3(g,0,0)),n3(p2+vec3(0,g,0))-n3(p2-vec3(0,g,0)),n3(p2+vec3(0,0,g))-n3(p2-vec3(0,0,g)));N=normalize(N-gr*1.1-g2*.75);tone=fbm(ob*3.+sd,4);al=mix(vec3(.075,.066,.062),vec3(.30,.255,.215),smoothstep(.25,.75,tone));}
 vec3 L=uKey.w>.5?normalize(-wp):uSun;float r=length(wp),at=uKey.w>.5?1./(.35+r*r*.085):1.;float nl=max(dot(N,L),0.);vec3 col=al*(uKey.rgb*nl*at*2.1+uAmb.rgb);col+=(al*.6+.05)*uKey.rgb*(.25+at)*pow(1.-max(dot(N,-rd),0.),2.5)*1.1*max(dot(rd,L)+.35,0.);
 float cr=rid(ob*2.3+sd,4);col+=lava(inf.x*(.30+1.0*smoothstep(.66,.93,cr)))*1.25*step(.001,inf.x);o=vec4(col*uFade1,1.);}`,
  GAME:`in vec2 v;out vec4 o;uniform sampler2D uG0,uG1,uD;uniform vec4 uCam2;/* projected camera u,v (cells), device px per cell, picture height in px */uniform vec2 uVp;uniform float uSize;
uniform vec4 uW1,uW2;/* a wave: where it began (cells), how far it has come, its light */uniform vec4 uLook;/* x sun, y haze, z how bare the untouched ground is, w edge fog */uniform float uCl;
/* clouds that stand over the map: seen from far above only */
float pf(vec2 p,int o){return fbm(vec3(p*(16.5/uSize)+vec2(T*.10,T*.035),T*.014),o);}
vec4 puff(vec2 p){vec2 c=p+uSize*.012;float f=pf(c,6),g=pf(c-uSize*.007,5),a=smoothstep(.535,.70,f);return vec4(mix(vec3(.42,.50,.63),vec3(1.,.985,.95),sat(.60+(f-g)*6.5+a*.12)),a*.90);}
void main(){vec2 uv=v*.5+.5;vec4 g=texture(uG0,vec2(uv.x,1.-uv.y)),s=texture(uG1,vec2(uv.x,1.-uv.y));vec3 c=g.rgb*(1.-s.a)+s.rgb;
 vec2 px=vec2(uv.x*uVp.x,(1.-uv.y)*uVp.y);float a=(px.x-uVp.x*.5)/uCam2.z/.70710678+uCam2.x,b=((px.y-uVp.y*.5)/uCam2.z+uCam2.y)/.35355339;vec2 p=vec2(b+a,b-a)*.5;vec2 q=p/uSize;
 vec4 m=texture(uD,clamp(q,.0,1.));float land=smoothstep(-.012,.004,m.r)*(1.-smoothstep(.3,.7,m.g));c=pow(max(c,0.),vec3(2.2));
 float j=(fbm(vec3(p*.09,3.),4)-.5);float d1=length(p-uW1.xy)+j*uSize*.05*2.,k=uW1.z<=0.?0.:smoothstep(uW1.z,uW1.z-uSize*.035,d1);
 if(uLook.z>0.){float l=dot(c,vec3(.3,.59,.11));float n=fbm(vec3(p*.35,7.),4);vec3 r=mix(vec3(.105,.082,.066),vec3(.30,.235,.18),n)*(.55+2.2*l);r=mix(r,vec3(.16,.13,.115)*(.7+2.*l),smoothstep(.45,.75,m.r));vec3 w=mix(c*vec3(.50,.60,.66),vec3(l)*vec3(.35,.5,.6),.35);c=mix(c,mix(w,r,land),(1.-k)*uLook.z);}
 float w1=uW1.w*exp(-pow((d1-uW1.z)/(uSize*.012),2.)),tr=uW1.w*k*exp(-max(uW1.z-d1,0.)/(uSize*.05));
 c+=mix(vec3(1.,.82,.40),vec3(.42,1.,.46),.5)*(w1*1.3+tr*.10)*(.35+1.1*n3(vec3(p*.9,T*.8)));
 float d2=length(p-uW2.xy)+j*5.,w2=uW2.w*exp(-pow((d2-uW2.z)/2.6,2.));c+=vec3(1.,.78,.42)*.7*w2*(.4+1.2*n3(vec3(p*1.3,T)));
 /* sparks of life rise where the wave has passed: small round lights, each on its own way */
 {float in2=uW2.w*smoothstep(uW2.z,uW2.z-uSize*.05,d2)*smoothstep(uW2.z-uSize*.16,uW2.z-uSize*.02,d2);if(in2>.002)for(int k=0;k<2;k++){vec2 q=vec2(p.x-p.y,(p.x+p.y)*.5+T*(.55+.3*float(k)))*(.42+.25*float(k))+float(k)*7.3,g=floor(q),f=fract(q)-.5;float h1=n3(vec3(g*7.31,3.)),h2=n3(vec3(g*5.17,9.));vec2 o=vec2(h1-.5,h2-.5)*.9+vec2(sin(T*1.7+h1*40.)*.08,0.);float r=length(f-o);c+=vec3(1.,.82,.46)*in2*step(.42,n3(vec3(g*3.3,17.)))*(.0035/(r*r+.0022))*smoothstep(.34,.0,r)*(.55+.45*sin(T*3.+h2*50.));}}
 /* sun and the shadows of clouds moving over the land */
 float cl=smoothstep(.42,.70,fbm(vec3(p*.028+vec2(T*.10,T*.04),T*.01),4));c*=mix(1.,mix(1.14,.66,cl),uLook.x);c*=mix(vec3(1.),vec3(1.10,1.01,.86),uLook.x*.7);
 vec2 e=smoothstep(vec2(-.004),vec2(.035),q)*smoothstep(vec2(1.004),vec2(.965),q);float fog=(1.-e.x*e.y);fog=sat(fog*1.25-.12+(fbm(vec3(p*.05,T*.05),4)-.5)*.5*step(.02,fog));if(uCl>.002){c*=1.-uCl*.46*smoothstep(.53,.70,pf(p-uSize*.010,4));vec4 pu=puff(p);c=mix(c,pow(pu.rgb,vec3(2.2)),pu.a*uCl);}vec3 fc=mix(vec3(.30,.40,.54),vec3(.86,.88,.92),fbm(vec3(p*.035+T*.03,2.),4));c=mix(c,fc,fog*uLook.w);
 c=mix(c,vec3(.55,.66,.82),uLook.y*smoothstep(.45,1.05,uv.y)*.55);o=vec4(c,1.);}`,
  /* the same acts on a phone: nothing of the game's picture is copied; this is laid over it, clear where nothing is */
  OVER:`in vec2 v;out vec4 o;uniform sampler2D uD;uniform vec4 uCam2;uniform vec2 uVp;uniform float uSize,uAsp;uniform vec4 uW1,uW2,uLook,uVeil,uFade,uP;uniform vec4 uShock[3];uniform sampler2D uB;uniform float uCl,uBk;
/* clouds that stand over the map: seen from far above only */
float pf(vec2 p,int o){return fbm(vec3(p*(16.5/uSize)+vec2(T*.10,T*.035),T*.014),o);}
vec4 puff(vec2 p){vec2 c=p+uSize*.012;float f=pf(c,6),g=pf(c-uSize*.007,5),a=smoothstep(.535,.70,f);return vec4(mix(vec3(.42,.50,.63),vec3(1.,.985,.95),sat(.60+(f-g)*6.5+a*.12)),a*.90);}
vec4 O=vec4(0.);void lay(vec3 c,float a){a=sat(a);O=vec4(c*a,a)+O*(1.-a);}void lit(vec3 c){float m=max(c.r,max(c.g,c.b));if(m>.003)lay(c/m,min(m,.96));}
float ht(vec2 q){return texture(uD,q).r;}
void main(){vec2 uv=v*.5+.5;vec2 px=vec2(uv.x*uVp.x,(1.-uv.y)*uVp.y);float a=(px.x-uVp.x*.5)/uCam2.z/.70710678+uCam2.x,b=((px.y-uVp.y*.5)/uCam2.z+uCam2.y)/.35355339;vec2 p=vec2(b+a,b-a)*.5,q=p/uSize;
 vec4 m=texture(uD,clamp(q,0.,1.));float land=smoothstep(-.012,.004,m.r)*(1.-smoothstep(.3,.7,m.g));
 float j=fbm(vec3(p*.09,3.),4)-.5,d1=length(p-uW1.xy)+j*uSize*.1,k=uW1.z<=0.?0.:smoothstep(uW1.z,uW1.z-uSize*.035,d1);
 if(uLook.z>0.&&k<1.){vec2 e=vec2(1./uSize,0.);float sl=(ht(q-e.xy)+ht(q-e.yx)-ht(q+e.xy)-ht(q+e.yx))*2.6;float n=fbm(vec3(p*.35,7.),4),g=fbm(vec3(p*1.9,2.),4);
  vec3 r=mix(vec3(.30,.255,.225),vec3(.60,.53,.455),n)*(.80+.42*g);r=mix(r,vec3(.40,.365,.34)*(.75+.5*g),smoothstep(.45,.75,m.r));r=mix(r,vec3(.80,.80,.82),smoothstep(.80,.98,m.r+(g-.5)*.2)*.5);r*=clamp(1.+sl*3.2,.45,1.45);
  float un=(1.-k)*uLook.z;lay(vec3(.03,.07,.12),un*.42*(1.-land));lay(r,un*land);}
 float cl=smoothstep(.42,.70,fbm(vec3(p*.028+vec2(T*.10,T*.04),T*.01),4));lay(vec3(.05,.07,.12),cl*uLook.x*.24);lay(vec3(1.,.90,.66),(1.-cl)*uLook.x*.07);if(uCl>.002){lay(vec3(.03,.05,.10),uCl*.44*smoothstep(.53,.70,pf(p-uSize*.010,4)));vec4 pu=puff(p);lay(pu.rgb,pu.a*uCl);}
 float w1=uW1.w*exp(-pow((d1-uW1.z)/(uSize*.012),2.)),tr=uW1.w*k*exp(-max(uW1.z-d1,0.)/(uSize*.05));lit(mix(vec3(1.,.82,.40),vec3(.42,1.,.46),.5)*(w1*.95+tr*.16)*(.35+1.1*n3(vec3(p*.9,T*.8))));
 float d2=length(p-uW2.xy)+j*5.,w2=uW2.w*exp(-pow((d2-uW2.z)/2.6,2.));lit(vec3(1.,.84,.52)*.85*w2*(.4+1.2*n3(vec3(p*1.3,T))));
 {float in2=uW2.w*smoothstep(uW2.z,uW2.z-uSize*.05,d2)*smoothstep(uW2.z-uSize*.16,uW2.z-uSize*.02,d2);if(in2>.002)for(int i=0;i<2;i++){vec2 s=vec2(p.x-p.y,(p.x+p.y)*.5+T*(.55+.3*float(i)))*(.42+.25*float(i))+float(i)*7.3,g=floor(s),f=fract(s)-.5;float h1=n3(vec3(g*7.31,3.)),h2=n3(vec3(g*5.17,9.));vec2 c=vec2(h1-.5,h2-.5)*.9+vec2(sin(T*1.7+h1*40.)*.08,0.);float r=length(f-c);lit(vec3(1.,.86,.55)*min(1.,in2*step(.42,n3(vec3(g*3.3,17.)))*(.0045/(r*r+.0030))*smoothstep(.34,.0,r)*(.55+.45*sin(T*3.+h2*50.))));}}
 vec2 e=smoothstep(vec2(-.004),vec2(.035),q)*smoothstep(vec2(1.004),vec2(.965),q);float fog=(1.-e.x*e.y);fog=sat(fog*1.25-.12+(fbm(vec3(p*.05,T*.05),4)-.5)*.5*step(.02,fog));lay(pow(mix(vec3(.30,.40,.54),vec3(.86,.88,.92),fbm(vec3(p*.035+T*.03,2.),4)),vec3(1./2.2)),fog*uLook.w);
 lay(pow(vec3(.55,.66,.82),vec3(1./2.2)),uLook.y*smoothstep(.45,1.05,uv.y)*.45);
 for(int i=0;i<3;i++){if(uShock[i].w<.001)continue;vec2 d=(v-uShock[i].xy)*vec2(uAsp,1.);float r=length(d),z=(r-uShock[i].z),n=.5+n3(vec3(normalize(d+1e-5)*4.,T*.6));lit(vec3(1.,.86,.56)*uShock[i].w*(exp(-z*z*2600.)*.9+exp(-z*z*120.)*.20*step(z,0.)+exp(z*9.)*step(z,0.)*.10)*n);}
 /* the glow of the game's own picture (a small copy of it), and beams of the sun through the clouds */
 if(uBk>.001){vec3 bl=texture(uB,vec2(uv.x,1.-uv.y)).rgb;vec2 su=vec2(-.75,1.5),dd=(su-v);float an=atan(dd.x*uAsp,dd.y);float bm=pow(n3(vec3(an*9.,T*.10,2.)),2.)*.8+pow(n3(vec3(an*23.,T*.16,5.)),3.);bm*=smoothstep(-1.1,1.1,v.y)*(.35+1.3*dot(texture(uB,vec2(uv.x,1.-uv.y)+vec2(.02,-.03)).rgb,vec3(.4)));lit(bl*vec3(1.,.95,.84)*uBk*(.8+.6*uLook.x)+vec3(1.,.88,.62)*bm*uBk*.42*uLook.x);}
 lay(vec3(0.),uP.z*smoothstep(.35,1.55,length(v*vec2(.92,1.))));
 if(uVeil.x>.001){float A=0.;vec3 vc=vec3(0.);for(int i=0;i<3;i++){float z=fract(uVeil.y*.33+float(i)/3.),sc=mix(3.4,.55,z),f=fbm(vec3(v*vec2(uAsp,1.)*sc+float(i)*9.,T*.05+float(i)*3.),5),f2=fbm(vec3((v+vec2(.05,.09))*vec2(uAsp,1.)*sc+float(i)*9.,T*.05+float(i)*3.),4);float al=smoothstep(1.02-uVeil.x*1.12,1.30-uVeil.x*1.05,f+.12)*sin(z*3.1416);al=max(al,smoothstep(.72,1.,uVeil.x)*.8);
   vec3 c=mix(vec3(.50,.58,.72),mix(vec3(1.02,1.03,1.06),vec3(1.12,.94,.74),uVeil.z),sat(.55+(f-f2)*4.))*uVeil.w;vc+=(1.-A)*al*c;A+=(1.-A)*al;}A=max(A,smoothstep(.90,1.,uVeil.x));if(A>.001)lay(pow(clamp(vc/max(A,.01),0.,1.),vec3(1./2.2)),A);}
 lay(uFade.rgb,uFade.a);float gr=fract(sin(dot(gl_FragCoord.xy+fract(T)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;lay(vec3(step(0.,gr)),abs(gr)*uP.w*1.2);o=O;}`,
  LIGHT:`in vec2 v;out vec4 o;uniform float uAsp;uniform vec4 uL[3];/* x y (screen), size, strength */uniform vec3 uLc[3];uniform float uRay[3];uniform vec4 uShock[3];/* x y radius strength */
void main(){vec3 c=vec3(0.);for(int i=0;i<3;i++){float k=uL[i].w;if(k<.0005)continue;vec2 d=(v-uL[i].xy)*vec2(uAsp,1.);float r=length(d)/uL[i].z,a=atan(d.y,d.x);float core=.0070/(r*r+.0014)*exp(-r*1.1),halo=exp(-r*2.4)*.13;
  float ry=pow(n3(vec3(cos(a)*3.1,sin(a)*3.1,T*.22+float(i)*7.)),3.)*exp(-r*1.25)*.62+pow(n3(vec3(cos(a)*9.,sin(a)*9.,T*.35)),5.)*exp(-r*1.7)*.85;
  float st=exp(-abs(d.y)/uL[i].z*34.)*exp(-abs(d.x)/uL[i].z*.62)*.55;c+=uLc[i]*k*(core+halo+ry*uRay[i]+st*uRay[i]*.75);c+=vec3(1.)*k*core*.35;}
 for(int i=0;i<3;i++){if(uShock[i].w<.001)continue;vec2 d=(v-uShock[i].xy)*vec2(uAsp,1.);float r=length(d),q=(r-uShock[i].z);float n=.5+n3(vec3(normalize(d+1e-5)*4.,T*.6));c+=vec3(1.,.80,.44)*uShock[i].w*(exp(-q*q*2600.)*1.1+exp(-q*q*120.)*.18*step(q,.0)+exp(q*9.)*step(q,0.)*.10)*n;}
 o=vec4(c,0.);}`,
  DOWN:`in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uH;uniform float uK;void main(){vec2 u=v*.5+.5;vec3 s=texture(uT,u).rgb*4.+texture(uT,u+uH*vec2(-1.,-1.)).rgb+texture(uT,u+uH*vec2(1.,1.)).rgb+texture(uT,u+uH*vec2(1.,-1.)).rgb+texture(uT,u+uH*vec2(-1.,1.)).rgb;s/=8.;if(uK>0.){float l=max(s.r,max(s.g,s.b));s*=max(0.,l-uK)/max(l,1e-4);s=min(s,vec3(24.));}o=vec4(s,1.);}`,
  UP:`in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uH;uniform float uK;void main(){vec2 u=v*.5+.5;vec3 s=texture(uT,u+uH*vec2(-2.,0.)).rgb+texture(uT,u+uH*vec2(2.,0.)).rgb+texture(uT,u+uH*vec2(0.,2.)).rgb+texture(uT,u+uH*vec2(0.,-2.)).rgb+2.*(texture(uT,u+uH).rgb+texture(uT,u-uH).rgb+texture(uT,u+uH*vec2(1.,-1.)).rgb+texture(uT,u+uH*vec2(-1.,1.)).rgb);o=vec4(s/12.*uK,1.);}`,
  POST:`in vec2 v;out vec4 o;uniform sampler2D uT,uBl;uniform float uAsp;uniform vec4 uShock[3];uniform vec4 uP;/* x bloom, y tone, z vignette, w grain */uniform vec4 uVeil;/* x how thick, y how far flown, z warmth, w light */uniform vec4 uFade;/* rgb, amount */uniform vec4 uShaft;/* x y strength */uniform vec4 uGrade;/* contrast, saturation, warmth, 0 */uniform vec3 uSh;/* a pixel of the picture, how much to sharpen */
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=v*.5+.5,off=vec2(0.);float ab=.0009*dot(v,v)*uP.y;for(int i=0;i<3;i++){if(uShock[i].w<.001)continue;vec2 d=(v-uShock[i].xy)*vec2(uAsp,1.);float r=length(d),q=r-uShock[i].z;float f=exp(-q*q*260.)*uShock[i].w;off-=normalize(d+1e-5)/vec2(uAsp,1.)*f*.016*sign(-q);ab+=f*.0022;}
 vec2 w=u+off;vec3 c;c.r=texture(uT,w+v*ab).r;c.g=texture(uT,w).g;c.b=texture(uT,w-v*ab).b;if(uSh.z>.001){vec3 av=(texture(uT,w+vec2(uSh.x,0.)).rgb+texture(uT,w-vec2(uSh.x,0.)).rgb+texture(uT,w+vec2(0.,uSh.y)).rgb+texture(uT,w-vec2(0.,uSh.y)).rgb)*.25,df=c-av;c=max(c+clamp(df*uSh.z,-c*.22-.004,c*.22+.004),0.);}vec3 bl=texture(uBl,w).rgb;c+=bl*uP.x;
 if(uShaft.z>.001){vec2 s=uShaft.xy*.5+.5,d=(s-u)/22.,p=u;float k=1.;vec3 a=vec3(0.);p+=d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);for(int i=0;i<22;i++){a+=texture(uBl,p).rgb*k;k*=.93;p+=d;}c+=a/22.*uShaft.z;}
 if(uVeil.x>.001){float A=0.;vec3 vc=vec3(0.);for(int i=0;i<3;i++){float z=fract(uVeil.y*.33+float(i)/3.),sc=mix(3.4,.55,z),f=fbm(vec3(v*vec2(uAsp,1.)*sc+float(i)*9.,T*.05+float(i)*3.),5),f2=fbm(vec3((v+vec2(.05,.09))*vec2(uAsp,1.)*sc+float(i)*9.,T*.05+float(i)*3.),4);float a=smoothstep(1.02-uVeil.x*1.12,1.30-uVeil.x*1.05,f+.12)*sin(z*3.1416);a=max(a,smoothstep(.72,1.,uVeil.x)*.8);
   vec3 k=mix(vec3(.50,.58,.72),mix(vec3(1.02,1.03,1.06),vec3(1.12,.94,.74),uVeil.z),sat(.55+(f-f2)*4.))*uVeil.w;vc+=(1.-A)*a*k;A+=(1.-A)*a;}c=c*(1.-A)+vc;}
 vec3 t=mix(pow(clamp(c,0.,1.),vec3(1./2.2)),pow(aces(c*1.02),vec3(1./2.2)),uP.y);float l=dot(t,vec3(.3,.59,.11));t=mix(vec3(l),t,uGrade.y);t=mix(t,t*t*(3.-2.*t),uGrade.x);t*=mix(vec3(1.),vec3(1.05,1.,.93),uGrade.z);
 t*=1.-uP.z*smoothstep(.35,1.55,length(v*vec2(.92,1.)));t+=(fract(sin(dot(gl_FragCoord.xy+fract(T)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*uP.w;t=mix(t,uFade.rgb,uFade.a);o=vec4(t,1.);}`,
  ok(){if(this._ok!=null)return this._ok;try{const c=el('canvas'),g=c.getContext('webgl2');this._ok=!!(g&&(g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float')));const x=g&&g.getExtension('WEBGL_lose_context');if(x)x.loseContext()}catch(e){this._ok=false}return this._ok},
  /* everything the renderer owns is made here: once at the start, and again if the graphics card dropped it */
  init(cv,lite){this.lost=this.losses=0;this.lite=!!lite;const back=()=>{try{this.make(cv);this.link();this.world();this.lost=0;this.q=Math.max(.22,this.q*.6);this.steps=Math.min(this.steps,12)}catch(e){this.lost=2}};this.onL=e=>{e.preventDefault();this.lost=1;this.losses++;this.lostAt=performance.now()};this.onR=()=>{if(this.cv===cv&&W&&W.H&&this.linked)back();else if(this.cv===cv){try{this.make(cv);this.lost=0}catch(e){this.lost=2}}};cv.addEventListener('webglcontextlost',this.onL);cv.addEventListener('webglcontextrestored',this.onR);if(!this.make(cv))return false;
    this.coarse=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches;this.q=this.lite?.5:this.coarse?.7:.6;this.top=this.lite?.65:1;this.steps=this.lite?14:22;this.low=this.coarse&&!this.lite?.42:.2;this.tried=null;this.limit=0;this.prof=null;this.em=null;this.pn=this.slow=0;return true},
  make(cv){const gl=this.gl=cv.getContext('webgl2',{alpha:LEAN,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl)return false;this.cv=cv;gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');gl.getExtension('KHR_parallel_shader_compile');
    const mk=this.mk=(vs,fs)=>{const p=gl.createProgram();p.s=[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].map(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o);return o});gl.linkProgram(p);p.u={};return p},C=this.COMMON;
    this.P={sky:mk(this.FULL,C+this.SKY),pt:mk(C+this.PTV,this.PTF),planet:mk(this.FULL,C+this.PLANET),bake:mk(this.FULL,C+this.BAKE),fine:mk(this.FULL,C+this.FINE),disc:mk(this.FULL,C+this.DISC),body:mk(C+this.BV,C+this.BF),game:mk(this.FULL,C+(LEAN?this.OVER:this.GAME)),light:mk(this.FULL,C+this.LIGHT),down:mk(this.FULL,C+this.DOWN),up:mk(this.FULL,C+this.UP),post:mk(this.FULL,C+this.POST)};
    /* a block of noise that repeats without a seam */
    const n=32,d=new Uint8Array(n*n*n),r=rng(90210);for(let i=0;i<d.length;i++)d[i]=r()*256;this.noise=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,this.noise);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,n,n,n,0,gl.RED,gl.UNSIGNED_BYTE,d);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT],[gl.TEXTURE_WRAP_R,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_3D,k,v);
    this.va=gl.createVertexArray();gl.bindVertexArray(this.va);this.tS=this.tex();this.tD=this.tex();this.tC=this.tex();this.g0=this.tex();this.g1=this.tex();this.F=null;this.B=null;this.K=this.M=0;this.tK=this.tE=null;this.old=0;this.gs={};this.balls=[this.ball(11),this.ball(44)];gl.bindVertexArray(this.va);return true},
  /* a ball of triangles (a cube blown up), n to a side */
  ball(n){const gl=this.gl,V=[],I=[];for(let f=0;f<6;f++){const o=V.length/3;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=Math.tan((i/n*2-1)*.7854),b=Math.tan((j/n*2-1)*.7854),p=[[1,b,-a],[-1,b,a],[a,1,-b],[a,-1,b],[a,b,1],[-a,b,-1]][f],l=Math.hypot(...p);V.push(p[0]/l,p[1]/l,p[2]/l)}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=o+j*(n+1)+i;I.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)}}const va=gl.createVertexArray();gl.bindVertexArray(va);const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);return{va,vb,ib,n:I.length}},
  /* what is drawn once: the cube of the young world, and the map worked finer. A slow machine gets smaller ones; where they cannot be made the first renderer (PLANET0) draws the globe */
  bakes(){const gl=this.gl;if(this.tK||this.old)return;const f=gl.createFramebuffer();try{gl.bindVertexArray(this.va);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,f);
      const par=(T_,lin)=>{for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,lin],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(T_,k,v)},px=new Float32Array(4),face=(t,K,i)=>{gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,t,0);gl.viewport(0,0,K,K);this.use(this.P.bake,{uFace:{int:i}});this.tri()},cube=K=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);for(let i=0;i<6;i++)gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.RGBA16F,K,K,0,gl.RGBA,gl.HALF_FLOAT,null);par(gl.TEXTURE_CUBE_MAP,gl.LINEAR);return t};
      let K=this.K;if(!K){const t=cube(64);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)&&(face(t,64,0),gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE))throw new Error('no float cube');const go=()=>{const a=performance.now();face(t,64,1);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);return performance.now()-a};go();const ms=Math.min(go(),go());gl.deleteTexture(t);K=this.lite?512:LEAN||this.coarse?768:1024;while(K>128&&ms*6*(K/64)**2*.55>1300)K>>=1;K=this.K=K}
      const t=this.tK=cube(K);for(let i=0;i<6;i++){face(t,K,i);gl.flush()}gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);par(gl.TEXTURE_CUBE_MAP,gl.LINEAR_MIPMAP_LINEAR);
      const M=this.M=this.M||(K>=1024?2048:K>=768?1536:K>=512?1024:512),e=this.tE=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,e);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,M,M,0,gl.RGBA,gl.HALF_FLOAT,null);par(gl.TEXTURE_2D,gl.LINEAR);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,e,0);gl.viewport(0,0,M,M);this.use(this.P.fine,{uD:{tex:this.tS},uSize:W.N});this.tri();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,e);gl.generateMipmap(gl.TEXTURE_2D);par(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR);if(gl.getError())throw new Error('the young world could not be kept')}catch(er){console.warn(er);this.unbake();this.old=1;const x=this.P;x.planet0=this.mk(this.FULL,this.COMMON+this.PLANET0)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f)},
  unbake(){const gl=this.gl;if(this.tK)gl.deleteTexture(this.tK);if(this.tE)gl.deleteTexture(this.tE);this.tK=this.tE=null},
  /* how strong is this machine? the dearest picture of the opening (sea, clouds, land, air) is drawn very small, twice: the first
     time the driver finishes its programs, the second time is measured. The size of the picture and the care of the globe follow. */
  probe(){const gl=this.gl,S0=this.S,q0=this.q;if(!gl||this.lost)return 0;const S=this.S=Cinema.base();Object.assign(S,{T:3,size:1,sky:.4,stars:0,sea:1,storm:.5,cloud:.8,air:1,ice:1,bloom:.3,rocks:0,sun:[.5,.4,.77],land:[0,0,1,4],bio:[0,0,1,4],veil:0});S.cam.p=[0,0,2.6];S.cam.fov=.8;const px=new Uint8Array(4),go=n=>{this.q=n;this.render();const t=performance.now();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-t};
    const full=Math.sqrt(innerWidth*innerHeight)*Math.min(devicePixelRatio||1,2);const a=Math.min(.3,150/full*1.0),b=Math.min(.4,300/full);const t0=performance.now();go(a);const w0=performance.now()-t0;let ms=0;if(w0<1500){const t=performance.now();go(a);ms=performance.now()-t;if(ms<90){const t2=performance.now();go(b);const m2=performance.now()-t2;this.per=Math.max(.0,(m2-ms))/Math.max(1e-6,b*b-a*a);this.fix=Math.max(0,ms-this.per*a*a)}else{this.per=ms/(a*a);this.fix=0}}else{this.per=w0/(a*a);this.fix=0}
    /* the time a frame may take on the card, and the largest picture that keeps to it */
    const budget=this.coarse?21:15;this.q=cl(Math.sqrt(Math.max(1,budget-this.fix)/Math.max(.5,this.per)),.22,this.top);this.steps=this.q<.3?12:this.q<.5?18:this.lite?14:this.coarse?26:38;if(this.q>=this.low)this.q=Math.max(this.q,this.low+.08);this.S=S0||S;gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.probed={per:+this.per.toFixed(1),fix:+this.fix.toFixed(1),q:+this.q.toFixed(2)};return 1},
  /* have the programs been made? (they are compiled beside the game where the browser can) */
  ready(){const gl=this.gl,x=gl.getExtension('KHR_parallel_shader_compile');if(x)for(const k in this.P)if(!gl.getProgramParameter(this.P[k],x.COMPLETION_STATUS_KHR))return false;return true},
  link(){const gl=this.gl;for(const k in this.P){const p=this.P[k];if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('opening, '+k+': '+p.s.map(s=>gl.getShaderInfoLog(s)).join(' ')+gl.getProgramInfoLog(p))}this.linked=1},
  tex(){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));return t},
  /* the world that was made, as two pictures: its body (height over the sea, rivers and lakes, heat, woods) and its colours */
  world(){const gl=this.gl,N=W.N,A=new Float32Array(N*N*4),sea=W.sea,hi=Math.max(.05,W.H.reduce((a,b)=>b>a?b:a,0)-sea);let D=null;if(W.veg&&W.veg.chunks){D=new Float32Array(N*N);for(const c of W.veg.chunks)for(const t of c.trees){const i=(t.y|0)*N+(t.x|0),h=DV.trees[t.d]&&DV.trees[t.d].h||1;if(h>.9&&!t.prop)for(const j of[i,i-1,i+1,i-N,i+N])if(j>=0&&j<N*N)D[j]+=j===i?.5:.22}}
    for(let i=0;i<N*N;i++){const h=W.H[i]-sea;A[i*4]=h>=0?h/hi+.004:Math.max(-1,h/sea*2.2);A[i*4+1]=W.R[i]?1:0;A[i*4+2]=W.Vo[i];A[i*4+3]=D?Math.min(1,D[i]):0}
    /* seen from so far the land has no steps: its height is smoothed */{const B=new Float32Array(N*N);for(let k=0;k<2;k++){for(let i=0;i<N*N;i++)B[i]=A[i*4];for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x,l=B[i]>0;let s=B[i]*4,w=4;for(const[j,q]of[[i-1,2],[i+1,2],[i-N,2],[i+N,2],[i-N-1,1],[i-N+1,1],[i+N-1,1],[i+N+1,1]])if(B[j]>0===l){s+=B[j]*q;w+=q}A[i*4]=s/w}}}
    /* and its coasts have no corners: where land ends is read from how much land lies round a place */
    const A2=A.slice();{const f=new Float32Array(N*N),lh=new Float32Array(N*N),sh=new Float32Array(N*N);for(let i=0;i<N*N;i++){const l=A[i*4]>0;f[i]=l?1:0;lh[i]=l?A[i*4]:0;sh[i]=l?0:A[i*4]}const bl=(X,n)=>{const Y=new Float32Array(N*N);for(let k=0;k<n;k++){for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;Y[i]=(X[x?i-1:i]+2*X[i]+X[x<N-1?i+1:i])*.25}for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;X[i]=(Y[y?i-N:i]+2*Y[i]+Y[y<N-1?i+N:i])*.25}}};bl(f,2);bl(lh,1);bl(sh,2);for(let i=0;i<N*N;i++){const c=f[i]*2-1;A2[i*4]=c>0?Math.max(0,lh[i]/Math.max(.35,f[i]))*Math.min(1,c*1.6)+c*.012:sh[i]/Math.max(.35,1-f[i])*Math.min(1,-c*1.3)+c*.03}}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.tS);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,N,N,0,gl.RGBA,gl.FLOAT,A2);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.tD);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,N,N,0,gl.RGBA,gl.FLOAT,A);
    this.bakes();gl.activeTexture(gl.TEXTURE0);this.paint()},
  /* its colours, from the game's own ground. The land's are drawn out over the sea, so no blue shows on a beach */
  paint(){const gl=this.gl,c=el('canvas'),s=this.cs=c.width=c.height=Math.min(this.lite?1024:LEAN||this.coarse?1536:2048,W.mp),g=c.getContext('2d');g.imageSmoothingQuality='high';if(this.old)g.drawImage(W.WC,0,0,s,s);else{g.fillStyle='#6d6a4a';g.fillRect(0,0,s,s);const q=el('canvas'),h=q.getContext('2d');for(const k of[24,48,96,192]){q.width=q.height=k*2;h.imageSmoothingQuality='high';h.drawImage(W.LC,0,0,k*2,k*2);for(let i=0;i<4;i++)g.drawImage(q,0,0,s,s)}q.width=q.height=0}g.drawImage(W.LC,0,0,s,s);gl.bindTexture(gl.TEXTURE_2D,this.tC);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);c.width=c.height=0},
  /* a place of the map on the globe, and back */
  dir(x,y){const lo=(x/W.N-.5)*this.LON,la=(.5-y/W.N)*this.LAT;return[Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo)]},
  /* where a ray through the screen point (-1..1) meets the globe */
  pick(nx,ny){const S=this.S,C=S.cam,asp=this.cv.width/this.cv.height,t=Math.tan(C.fov/2),d=[0,1,2].map(i=>C.f[i]+nx*t*asp*C.r[i]+ny*t*C.u[i]),l=Math.hypot(...d);for(let i=0;i<3;i++)d[i]/=l;const b=C.p[0]*d[0]+C.p[1]*d[1]+C.p[2]*d[2],q=b*b-(C.p[0]**2+C.p[1]**2+C.p[2]**2)+1;const k=q>0?-b-Math.sqrt(q):-b,p=[0,1,2].map(i=>C.p[i]+d[i]*k),m=Math.hypot(...p)||1;return p.map(v=>v/m)},
  /* where a point of space stands on the screen: x, y (-1..1), depth */
  proj(p){const C=this.S.cam,asp=this.cv.width/this.cv.height,t=Math.tan(C.fov/2),e=[p[0]-C.p[0],p[1]-C.p[1],p[2]-C.p[2]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],z=dt(e,C.f);return[dt(e,C.r)/(Math.max(z,.001)*t*asp),dt(e,C.u)/(Math.max(z,.001)*t),z]},
  /* the picture is made at a share q of the screen's points and laid out at all of them (sharpened); over the game's own picture (a phone) there is only one layer */
  size(){const w=innerWidth,h=innerHeight,D=Math.min(devicePixelRatio||1,2),cap=D*Math.min(1,Math.sqrt(3.2e6/(w*h*D**2))),over=this.S.game&&LEAN,ow=(over?Math.max(this.q,.5):Math.min(1,this.q*1.7))*cap,W_=Math.max(64,Math.round(w*this.q*cap)),H_=Math.max(64,Math.round(h*this.q*cap)),OW=Math.max(64,Math.round(w*ow)),OH=Math.max(64,Math.round(h*ow)),key=W_+'x'+H_+'|'+OW+'x'+OH+(over?'o':'');if(this.key===key&&(this.F||over))return;this.key=key;if(this.cv.width!==OW||this.cv.height!==OH){this.cv.width=OW;this.cv.height=OH}this.free();if(over)return;const gl=this.gl;
    this.F={s:this.fb(W_,H_,1),n:this.fb(Math.max(32,W_>>1),Math.max(32,H_>>1)),b:[]};let a=W_,b=H_;for(let i=0;i<6&&a>12&&b>12;i++){a=a+1>>1;b=b+1>>1;this.F.b.push(this.fb(a,b))}},
  fb(a,b,deep){const gl=this.gl,t=this.tex();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,a,b,0,gl.RGBA,gl.HALF_FLOAT,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);let d=null;if(deep){d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,a,b);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d)}return{t,f,d,w:a,h:b}},
  free(){const gl=this.gl;if(!this.F)return;for(const f of[this.F.s,this.F.n,...this.F.b]){gl.deleteTexture(f.t);gl.deleteFramebuffer(f.f);if(f.d)gl.deleteRenderbuffer(f.d)}this.F=null},
  use(p,o){const gl=this.gl;gl.useProgram(p);const L=n=>p.u[n]!==undefined?p.u[n]:p.u[n]=gl.getUniformLocation(p,n);let t=1;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,this.noise);gl.uniform1i(L('uN'),0);gl.uniform1f(L('T'),this.S.T);
    for(const k in o){const v=o[k],l=L(k);if(l==null)continue;if(v&&v.cube){gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_CUBE_MAP,v.cube);gl.uniform1i(l,7)}else if(v&&v.tex){gl.activeTexture(gl.TEXTURE0+t);gl.bindTexture(gl.TEXTURE_2D,v.tex);gl.uniform1i(l,t++)}else if(v&&v.int!=null)gl.uniform1i(l,v.int);else if(typeof v==='number')gl.uniform1f(l,v);else if(v.arr)gl['uniform'+v.arr+'fv'](l,v.v);else gl['uniform'+v.length+'fv'](l,v)}},
  into(f){const gl=this.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,f?f.f:null);gl.viewport(0,0,f?f.w:this.cv.width,f?f.h:this.cv.height)},
  tri(){this.gl.drawArrays(this.gl.TRIANGLES,0,3)},
  /* the game's own picture of this frame (called right after draw(), while its buffers still stand) */
  grab(){const gl=this.gl;if(!gl||this.lost)return;if(LEAN)return this.glimpse();const put=(t,c)=>{const z=t===this.g0?'a':'b',same=this.gs[z]===c.width+'x'+c.height;this.gs[z]=c.width+'x'+c.height;gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);if(same)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,c);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)};gl.activeTexture(gl.TEXTURE1);if(Ground.ok&&Ground.cv)put(this.g0,Ground.cv);put(this.g1,cv)},
  /* a phone: only a stamp-sized copy of the game's picture is taken, every third frame; the glow is made from it */
  glimpse(){const gl=this.gl;if((this.gn=(this.gn||0)+1)%3!==1&&this.B)return;const a=innerWidth/innerHeight,w=Math.round(Math.sqrt(26000*a)),h=Math.round(w/a);if(!this.sm)this.sm=el('canvas');const c=this.sm;if(c.width!==w||c.height!==h){c.width=w;c.height=h;if(this.B)this.B.forEach(f=>{gl.deleteTexture(f.t);gl.deleteFramebuffer(f.f)});this.B=null}if(!this.B){this.B=[];let x=w,y=h;for(let i=0;i<4;i++){x=x+1>>1;y=y+1>>1;this.B.push(this.fb(x,y))}}
    const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.clearRect(0,0,w,h);if(Ground.ok&&Ground.cv)g.drawImage(Ground.cv,0,0,w,h);g.drawImage(cv,0,0,w,h);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.g0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
    gl.bindVertexArray(this.va);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);let src={t:this.g0,w,h};this.B.forEach((b,i)=>{this.into(b);this.use(this.P.down,{uT:{tex:src.t},uH:[1/src.w,1/src.h],uK:i?0:.60});this.tri();src=b});gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=this.B.length-1;i>0;i--){this.into(this.B[i-1]);this.use(this.P.up,{uT:{tex:this.B[i].t},uH:[.5/this.B[i].w,.5/this.B[i].h],uK:.85});this.tri()}gl.disable(gl.BLEND)},
  render(){const gl=this.gl,S=this.S;if(!gl||this.lost)return;this.size();if(S.game&&LEAN)return this.over();if(!S.game&&!this.old&&!this.tK&&this.linked&&W&&W.H)this.bakes();const F=this.F,w=F.s.w,h=F.s.h,asp=w/h,C=S.cam,t=Math.tan(C.fov/2),tn=[t*asp,t],cam={uCam:C.p,uF:C.f,uR:C.r,uU:C.u,uTan:tn};gl.bindVertexArray(this.va);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    if(S.game){this.into(F.s);this.use(this.P.game,{uG0:{tex:this.g0},uG1:{tex:this.g1},uD:{tex:this.tD},uCam2:[(cam_.x-cam_.y)/W.K*1,((cam_.x+cam_.y)*ISO_C/2-(cam_.l||0)*W.K)/W.K,W.K*cam_.z*dpr,0],uVp:[cv.width,cv.height],uSize:W.N,uCl:S.puff,uW1:S.w1,uW2:S.w2,uLook:S.look});this.tri()}
    else{
      this.into(F.n);this.use(this.P.sky,{...cam,uSky:[S.sky,S.unfold,S.hue,this.lite?9:S.deep||(this.coarse?12:15)],uG:S.galP,uGu:S.galU,uGv:S.galV,uGp:[S.galR,S.gal,S.T*.012,S.galIn]});this.tri();
      this.into(F.s);this.use(this.P.up,{uT:{tex:F.n.t},uH:[.8/F.n.w,.8/F.n.h],uK:1});this.tri();
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.DEPTH_TEST);const px=h/760*(this.coarse?1.15:1),n=this.lite?.5:this.coarse?.85:1,pts=(m,c,A,B,x)=>{this.use(this.P.pt,{...cam,uRes:[w,h],uMode:{int:m},uA:A,uB:B,uPx:px,uG:[0,0,0],uGu:[1,0,0],uGv:[0,0,1],...x});gl.drawArrays(gl.POINTS,0,c*n|0)};
      if(S.stars>.002)pts(0,15000,[S.unfold,S.stars,0,0],[0,0,0,S.size>.3?S.size*.985:0]);
      if(S.gal>.002)pts(1,46000,[S.galIn,S.gal,S.T*.012,0],[S.galR,0,0,0],{uG:S.galP,uGu:S.galU,uGv:S.galV});
      if(S.size>.002){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const k=2/h,U={...cam,uSun:S.sun,uSpan:[this.LON,this.LAT],uC:{tex:this.tC},uHS:this.HS,uSteps:{int:this.steps},uForm:[S.size,S.molten,S.crust,S.glow],uWat:[S.sea,S.storm,S.cloud,S.air],uLand:S.land,uBio:S.bio,uBolt:S.bolt,uMisc:[S.ice,S.ringB,S.ringL,S.expo]};
        if(this.old)this.use(this.P.planet0,{...U,uD:{tex:this.tD}});else this.use(this.P.planet,{...U,uE:{tex:this.tE},uK:{cube:this.tK},uLod:[k*this.K/1.5708,k*this.M/this.LON,k*this.cs/this.LON],uHit:S.hit,uHk:S.hk});this.tri()}
      if(S.disc[2]>.002){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);this.use(this.P.disc,{...cam,uDs:S.disc,uDn:[...S.discN,S.size*.985],uDc:S.discC,uHeat:S.discH});this.tri()}
      if((S.rocks>.002||S.bodies.length||S.met>0)&&this.tK){gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);const go=(m,b,n,A,B,x)=>{gl.bindVertexArray(b.va);this.use(this.P.body,{...cam,uK:{cube:this.tK},uSun:S.sun,uMode:{int:m},uA:A,uB:B,uKey:[...S.key,S.keyIn],uAmb:[...S.amb,S.size*.985],uFade1:1,...x});gl.drawElementsInstanced(gl.TRIANGLES,b.n,gl.UNSIGNED_SHORT,0,n)};
        if(S.rocks>.002)go(0,this.balls[0],this.lite?90:this.coarse?230:330,[S.gather,S.rocks,S.T,S.size],[0,0,1,5.3]);for(const b of S.bodies)go(1,this.balls[b.moon?1:0],1,[...b.p,b.r],[b.a||0,b.heat||0,b.moon?0:1,b.sd||1],b.x);if(S.met>0)go(2,this.balls[0],Math.min(26,S.met|0),[0,1,0,0],[0,0,1,2.2]);gl.bindVertexArray(this.va);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND)}
      gl.blendFunc(gl.ONE,gl.ONE);if(S.met>0)pts(4,26*150,[S.met|0,1.1,0,0],[0,0,0,S.size*.985]);
      if(S.dust>.002)pts(2,52000,[S.gather,S.dust,S.T,S.size],[0,0,0,S.size*.97]);
      if(S.mote>.002)pts(3,5000,[1,S.mote,S.T,S.size*1.0],[...S.moteC,S.size*.98])}
    if(S.game){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)}
    const L=S.lights,sh=[];for(let i=0;i<3;i++){const p=S.shock[i];sh.push(...(p||[0,0,0,0]))}
    if(L.length||S.shock.length){const l=[],c=[],r=[];for(let i=0;i<3;i++){const q=L[i];l.push(...(q?[q.x,q.y,q.s,q.k]:[0,0,1,0]));c.push(...(q?q.c:[0,0,0]));r.push(q?q.r:0)}this.use(this.P.light,{uAsp:asp,uL:{arr:4,v:l},uLc:{arr:3,v:c},uRay:{arr:1,v:r},uShock:{arr:4,v:sh}});this.tri()}
    gl.disable(gl.BLEND);let src=F.s;F.b.forEach((b,i)=>{this.into(b);this.use(this.P.down,{uT:{tex:src.t},uH:[1/src.w,1/src.h],uK:i?0:S.game?.92:.55});this.tri();src=b});
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=F.b.length-1;i>0;i--){this.into(F.b[i-1]);this.use(this.P.up,{uT:{tex:F.b[i].t},uH:[.5/F.b[i].w,.5/F.b[i].h],uK:.82});this.tri()}
    gl.disable(gl.BLEND);this.into(null);this.use(this.P.post,{uT:{tex:F.s.t},uBl:{tex:F.b[0].t},uAsp:asp,uShock:{arr:4,v:sh},uP:[S.bloom,S.tone,S.vig,S.grain],uVeil:[S.veil,S.veilZ,S.veilW,S.veilL],uFade:S.fade,uShaft:S.shaft,uGrade:S.grade,uSh:[1/w,1/h,this.q<.97?.55:.28]});this.tri()},
  over(){const gl=this.gl,S=this.S,asp=this.cv.width/this.cv.height,sh=[];gl.bindVertexArray(this.va);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);for(let i=0;i<3;i++)sh.push(...(S.shock[i]||[0,0,0,0]));this.into(null);this.use(this.P.game,{uD:{tex:this.tD},uB:{tex:this.B?this.B[0].t:this.g1},uBk:this.B?S.glowK:0,uCl:S.puff,uCam2:[(cam_.x-cam_.y)/W.K*1,((cam_.x+cam_.y)*ISO_C/2-(cam_.l||0)*W.K)/W.K,W.K*cam_.z*dpr,0],uVp:[cv.width,cv.height],uSize:W.N,uAsp:asp,uW1:S.w1,uW2:S.w2,uLook:S.look,uVeil:[S.veil,S.veilZ,S.veilW,S.veilL],uFade:S.fade,uP:[0,0,S.vig,S.grain],uShock:{arr:4,v:sh}});this.tri()},
  /* fewer pixels when the machine is slow, more when it is not */
  pace(ms){if(!(ms>0))return;/* a very slow picture is made smaller at once, not after a while (a single hitch is let pass) */if(ms>140){this.slow=(this.slow||0)+1;if(this.slow>=2){this.slow=0;this.pn=0;this.em=null;this.top=this.q=Math.max(.2,this.q*(ms>300?.55:.72));this.steps=Math.max(8,this.steps-(ms>300?14:8))}return}this.slow=0;this.em=this.em==null?ms:this.em+(ms-this.em)*.08;if((this.pn=(this.pn||0)+1)<24)return;this.pn=0;const lo=Math.min(this.low||.2,this.q);
    /* a smaller picture that is no faster was not the reason (a phone that saves its battery shows 30 a second, whatever it draws): then it is given back */
    if(this.tried){const t=this.tried;this.tried=null;if(this.em>t.em*.90){this.q=t.q;this.top=t.top;this.steps=t.steps;this.limit=t.em*1.35;return}}
    if(this.em>27&&this.q>lo+.001){if(this.em<this.limit)return;this.tried={q:this.q,top:this.top,steps:this.steps,em:this.em};this.q=Math.max(lo,this.q*.82);this.top=this.q;if(this.em>42)this.steps=Math.max(10,this.steps-8)}else if(this.em<17.5&&this.q<this.top){this.q=Math.min(this.top,this.q*1.06)}},
  /* the globe and the map are different work: each keeps its own size of picture */
  mode(g){const A=this.prof||(this.prof={});A[g?0:1]={q:this.q,top:this.top,steps:this.steps};const n=A[g?1:0]||{q:this.lite?.6:this.coarse?.9:.8,top:this.lite?.7:1,steps:this.steps};if(g&&LEAN){/* the map's acts are the fullest: what belongs to the globe is let go, and drawn again for the last act */this.unbake();this.free();this.key='';if(this.K>512)this.K=512}this.tried=null;this.limit=0;this.q=n.q;this.top=n.top;this.steps=n.steps;this.em=null;this.pn=this.slow=0},
  end(){const gl=this.gl;if(!gl)return;if(this.cv){this.cv.removeEventListener('webglcontextlost',this.onL);this.cv.removeEventListener('webglcontextrestored',this.onR)}this.free();this.unbake();if(this.B)for(const f of this.B){gl.deleteTexture(f.t);gl.deleteFramebuffer(f.f)}for(const b of this.balls){gl.deleteVertexArray(b.va);gl.deleteBuffer(b.vb);gl.deleteBuffer(b.ib)}this.B=null;if(this.sm){this.sm.width=this.sm.height=0;this.sm=null}this.key='';for(const t of[this.tS,this.tD,this.tC,this.g0,this.g1,this.noise])gl.deleteTexture(t);for(const k in this.P){for(const s of this.P[k].s)gl.deleteShader(s);gl.deleteProgram(this.P[k])}const x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext();this.gl=null;this.P=null;this.cv=null;this.linked=0;this.em=null},
};
const cam_=cam;   /* the game's camera, under a name the renderer's own do not hide */

;
