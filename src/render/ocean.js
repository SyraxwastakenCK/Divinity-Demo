/* ---- src/render/ocean.js ---- */
'use strict';
/* ===== The sea, the lakes and their waves, shaded by the graphics card =====
   Water (water.js) shaded the moving surface on the processor, some thousands of coarse points ten times a second. Here every pixel of the screen gets its own:
     colour   from turquoise shallows over the sand to the deep blue, with broad darker and lighter fields far out; lakes keep the fresh-water colours of the rivers
     waves    three layers of swell and chop running over each other (one tiling picture of waves, worked out once), lit by the sun of the hour, with glints
     shore    breakers that roll in along the coast and round every sea rock, break into lacy foam, wash up and draw back; light dances on the bottom of the shallows
     storm    higher, greyer, with white caps
   Two small pictures go to the card: the field (one point a cell: how far the land is, how deep it is, sea or lake, and the exact water line) and the waves.
   The rivers are still drawn by Water. Where the card cannot do this, all of it is still drawn by Water. */
const Ocean={
  off:false,S:256,F:null,T:null,ws:0,key:'',
  on(){return!this.off&&typeof Ground!=='undefined'&&Ground.ok&&!!Ground.sea},
  decl:`uniform sampler2D tf;uniform sampler2D tv;uniform vec4 oc;uniform vec4 oa;uniform vec4 ob;uniform vec4 od;
      /* the field, rounded off (cubic B-spline out of four reads), so that the waves follow the coast in curves and not in cells */
      vec4 fieldAt(vec2 x,float n){x-=0.5;vec2 f=fract(x);x-=f;vec2 f2=f*f;vec2 f3=f2*f;vec2 w0=(1.0-3.0*f+3.0*f2-f3)/6.0;vec2 w1=(4.0-6.0*f2+3.0*f3)/6.0;vec2 w3=f3/6.0;vec2 w2=1.0-w0-w1-w3;
        vec2 g0=w0+w1;vec2 g1=w2+w3;vec2 h0=(x-0.5+w1/g0)/n;vec2 h1=(x+1.5+w3/g1)/n;
        return(texture2D(tf,h0)*g0.x+texture2D(tf,vec2(h1.x,h0.y))*g1.x)*g0.y+(texture2D(tf,vec2(h0.x,h1.y))*g0.x+texture2D(tf,h1)*g1.x)*g1.y;}`,
  /* read once: how far, how deep, sea or lake, the water line */
  head:`vec4 f0=vec4(0.0);if(oc.x>0.0)f0=texture2D(tf,mp/oc.x);bool deep=f0.a>0.67;`,
  /* c = the painted ground (rgb); mp = the place on the map; oc = cells across, storm 0..1, the coming of the breakers 0..1, how near the eye is 0..1 */
  body:`if(oc.x>0.0){float wl=f0.a;float wm=smoothstep(0.515,0.66,wl);
        if(wm>0.0){vec4 f=f0;if(f0.r<0.66)f=fieldAt(mp,oc.x);   /* out at sea the one read will do */
          float d=max(0.0,f.r*14.0-0.38);float e=f.g;float lake=1.0-smoothstep(0.35,0.65,f.b);float st=oc.y;
          vec2 r1=vec2(mp.x*0.8+mp.y*0.6,mp.y*0.8-mp.x*0.6);vec2 r2=vec2(mp.x*0.6-mp.y*0.8,mp.x*0.8+mp.y*0.6);
          vec4 a1=texture2D(tv,mp/27.0+oa.xy);vec4 a2=texture2D(tv,r1/10.3+oa.zw);vec4 a3=texture2D(tv,r2/4.3+ob.xy);float br=texture2D(tv,r1/118.0+ob.zw).r;
          vec2 q2=a2.gb-0.5;vec2 q3=a3.gb-0.5;float calm=smoothstep(0.0,3.0,d);float amp=mix(1.0+st*0.7,0.5,lake)*(0.45+0.55*calm);
          vec2 g=((a1.gb-0.5)*1.25+(q2.x*vec2(0.8,0.6)+q2.y*vec2(-0.6,0.8))*(1.0+st*0.5)+(q3.x*vec2(0.6,-0.8)+q3.y*vec2(0.8,0.6))*0.8)*amp;
          float h=a1.r*0.45+a2.r*0.33+a3.r*0.22;float lit=dot(g,normalize(sun.xy+vec2(0.0001)));
          /* how deep: the shallows let the sand through */
          vec3 cs=mix(vec3(0.43,0.79,0.73),vec3(0.42,0.72,0.74),lake);vec3 cm=mix(vec3(0.15,0.46,0.58),vec3(0.14,0.44,0.62),lake);vec3 cd=mix(vec3(0.050,0.205,0.365),vec3(0.09,0.33,0.52),lake);
          float dp=mix(e,e*2.4,lake)+(a1.r-0.5)*0.05;vec3 w=mix(cs,cm,smoothstep(0.015,0.27,dp));w=mix(w,cd,smoothstep(0.2,0.95,dp+(br-0.5)*0.55));w*=1.0+(br-0.5)*0.34*smoothstep(0.2,0.6,dp);
          float sh=1.0-smoothstep(0.0,0.16,dp);w=mix(w,c.rgb*vec3(0.93,1.02,1.02),0.34*sh);
          if(sh>0.0&&oc.w>0.0){float ca=smoothstep(0.52,0.9,texture2D(tv,r2/3.1-oa.zw+q2*0.16).a*(0.6+0.8*a2.r));w+=vec3(0.16,0.2,0.16)*ca*sh*oc.w*(1.0-lake*0.5);}
          /* the waves: one side in the light, the other dark; pale crests, deep troughs */
          w*=1.0+lit*0.62+(h-0.5)*0.34*amp;
          /* ripples: two nets of pale strokes lying along the crests, seen only where both meet, so that they come and go */
          vec2 sk=vec2((mp.x-mp.y)*0.7071,(mp.x+mp.y)*0.7071)+g*1.1;float n1=texture2D(tv,sk*vec2(0.052,0.088)+oa.xy*vec2(2.0,-3.0)).a;float n2=texture2D(tv,sk*vec2(0.069,0.061)*vec2(-1.0,1.0)+oa.wz).a;
          float rp=min(n1,n2);rp=smoothstep(0.24,0.62,rp+(a1.r-0.5)*0.22);w=mix(w,w*1.28+vec3(0.045,0.10,0.115),rp*(0.40+0.35*calm)*mix(1.0,0.6,lake)*od.z);
          w=mix(w,vec3(dot(w,vec3(0.3,0.5,0.2)))*vec3(0.78,0.93,1.02),st*0.42*(1.0-lake*0.4));
          /* glints of the sun on the steep little faces */
          float gl=smoothstep(0.55,0.8,rp*0.55+lit*0.9+(a3.r-0.5)*0.7)*smoothstep(0.5,0.72,a2.r)*smoothstep(0.30,0.62,n1)*od.x;w+=vec3(1.0,0.97,0.86)*gl*0.34*(1.0-st*0.8)*(0.4+0.6*oc.w);
          /* foam */
          float lc=a3.a*0.55+a2.a*0.6;float fo=0.0;float wob=(a1.r-0.5)*2.6+(a2.r-0.5)*1.1;
          if(d<7.5){float sea=1.0-lake;float ph=d*0.43+wob*0.5+oc.z;float k=fract(ph);float id=floor(ph);float nr=(1.0-smoothstep(2.2,6.6,d+wob*0.5))*smoothstep(0.1,0.9,d);
            float part=smoothstep(0.34,0.62,texture2D(tv,mp/19.0+vec2(id*0.37,id*0.61)).r+0.1*st);             /* no wave breaks along the whole coast at once */
            float front=smoothstep(0.0,0.05,k)*(1.0-smoothstep(0.05,0.17,k));float tail=smoothstep(0.05,0.1,k)*(1.0-smoothstep(0.12,0.75,k));
            fo+=(front*(0.55+0.5*lc)+tail*smoothstep(0.42,0.95,lc)*0.75)*part*nr*(1.0-smoothstep(3.0,6.5,d))*sea*(0.9+st*0.5);
            w*=1.0-0.2*smoothstep(0.72,0.99,k)*part*nr*sea;w+=vec3(0.05,0.11,0.10)*smoothstep(0.0,0.1,k)*(1.0-smoothstep(0.1,0.4,k))*part*nr*sea;
            /* and the wash at the very edge, up the sand and back */
            float ed=0.42+0.30*sin(oc.z*6.2832+wob*2.1)+(lc-0.55)*0.55;ed*=mix(1.0+st*0.5,0.42,lake);fo+=smoothstep(ed,ed-0.22,d)*(0.45+0.55*smoothstep(0.25,0.8,lc))+0.5*smoothstep(0.10,0.0,abs(d-ed-0.1))*sea;}
          fo+=smoothstep(0.66-st*0.17,0.84-st*0.14,h*0.75+a2.a*0.25+(br-0.5)*0.22)*smoothstep(0.38,0.8,n1*0.55+a3.a*0.45)*calm*(1.0-lake)*(0.3+st*0.7)*od.y;
          w=mix(w,vec3(0.94,0.975,0.985)*(0.93+0.1*lit),clamp(fo,0.0,0.94));
          c.rgb=mix(c.rgb,w,wm);}}`,
  /* ---------- the picture of the waves: 52 waves that fit the tile, with pointed crests; red the height, green and blue the slope, alpha the lace of foam ---------- */
  waves(){if(this.WV)return this.WV;const S=this.S,S1=S-1,H=new Float32Array(S*S);let sd=20611;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,LUT=new Float32Array(1024);for(let i=0;i<1024;i++)LUT[i]=Math.exp(Math.sin(i/1024*6.28318)*1.15)-1.36;
    for(let w=0;w<52;w++){const a=.5+(r()-.5)*3*(w<14?.75:1.3),k=2+Math.pow(r(),1.5)*(w<14?3.4:13),kx=Math.round(Math.cos(a)*k),ky=Math.round(Math.sin(a)*k),l=Math.hypot(kx,ky);if(l<1.5)continue;const A=Math.pow(l,-1.55)*(.6+r()*.8),p=r()*1024,ux=kx*1024/S,uy=ky*1024/S;
      for(let y=0;y<S;y++){let q=p+y*uy+1048576;for(let x=0;x<S;x++){H[y*S+x]+=LUT[q&1023]*A;q+=ux}}}
    let m=0,v=0;for(const h of H)m+=h;m/=S*S;for(const h of H)v+=(h-m)**2;v=Math.sqrt(v/(S*S));let gv=0;for(let i=1;i<S*S-1;i++)gv+=(H[i+1]-H[i-1])**2;gv=Math.sqrt(gv/(S*S))/v||1;const c8=x=>Math.max(0,Math.min(255,Math.round(x))),P=new Uint8Array(S*S*4);
    /* the lace: the borders between cells of foam, bent by the waves */
    const G=11,cx=[],cy=[];for(let i=0;i<G*G;i++){cx.push(.15+r()*.7);cy.push(.15+r()*.7)}
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,h=(H[i]-m)/v,gx=(H[y*S+(x+1&S1)]-H[y*S+(x-1&S1)])/v,gy=(H[(y+1&S1)*S+x]-H[(y-1&S1)*S+x])/v,X=(x+h*3.4)/S*G,Y=(y+gx/gv*2.6)/S*G,X0=Math.floor(X),Y0=Math.floor(Y);let f1=9,f2=9;
      for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const u=X0+a,w=Y0+b,j=((w%G)+G)%G*G+((u%G)+G)%G,q=Math.hypot(u+cx[j]-X,w+cy[j]-Y);if(q<f1){f2=f1;f1=q}else if(q<f2)f2=q}
      P[i*4]=c8(128+h*47);P[i*4+1]=c8(128+gx/gv*40);P[i*4+2]=c8(128+gy/gv*40);P[i*4+3]=c8(255*Math.pow(Math.max(0,1-(f2-f1)*1.75),1.35))}
    return this.WV=P},
  /* ---------- the field, from what Water knows of the coast ---------- */
  field(){const N=W.N,H=W.H,sea=W.sea,D=Water.D,O=W.O,n=N*N,P=new Uint8Array(n*4),L=typeof Reefs!=='undefined'?Reefs.shoal:null;
    for(let i=0;i<n;i++){const u=sea-H[i];let e=u*5;if(L&&L[i]<255)e=Math.min(e,.03+L[i]*.0045);P[i*4]=Math.max(0,Math.min(255,D[i]/14*255));P[i*4+1]=Math.max(0,Math.min(255,e*255));P[i*4+2]=O[i]?255:0;P[i*4+3]=Math.max(0,Math.min(255,127.5+u/.06*255))}
    /* the land beside the sea counts as sea, so that a shore is not shaded as half a lake */
    for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x;if(H[i]>=sea){let o=0;for(const j of[i-1,i+1,i-N,i+N,i-N-1,i-N+1,i+N-1,i+N+1])if(H[j]<sea&&O[j]){o=1;break}if(o)P[i*4+2]=255}}
    return P},
  tex(gl,t,S,px,rep){gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,px);const w=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,rep?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(rep)gl.generateMipmap(gl.TEXTURE_2D)},
  /* is there no graphics card, only the processor playing one? Then these waves would cost it three pictures out of four, and Water draws them as before (keep: for looking at them all the same) */
  soft(gl){try{const x=gl.getExtension('WEBGL_debug_renderer_info');return/swiftshader|llvmpipe|softpipe|software|basic render/i.test(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'')}catch(e){return false}},
  /* once a frame, after the other pictures are bound */
  bind(gl,U,pc){if(!Ground.sea)return;if(this.gl!==gl&&this.soft(gl)&&!this.keep)this.off=true;if(this.off||!W||!Water.ready||!Water.D){gl.uniform4f(U.oc,0,0,0,0);return}
    if(this.gl!==gl){this.gl=gl;this.T=gl.createTexture();this.F=gl.createTexture();this.key='';gl.activeTexture(gl.TEXTURE6);this.tex(gl,this.T,this.S,this.waves(),true);this.WV=null;
      const a=Ground.aniso;if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(2,gl.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))}
    gl.activeTexture(gl.TEXTURE5);if(this.D!==Water.D){this.D=Water.D;this.tex(gl,this.F,W.N,this.field(),false)}else gl.bindTexture(gl.TEXTURE_2D,this.F);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,this.T);gl.uniform1i(U.tf,5);gl.uniform1i(U.tv,6);
    const t=vt,wx=Env.weather?Env.weather():{},want=wx.shelter?1:0,dt=Math.max(0,Math.min(1,t-(this.at||t)));this.at=t;this.ws+=(want-this.ws)*Math.min(1,dt*.35);const f=x=>x-Math.floor(x),s=this.ws;
    gl.uniform4f(U.oc,W.N,s,f(t*.115),Math.min(1,Math.max(0,(pc-7)/26)));gl.uniform4f(U.oa,f(t*.0125),f(t*.0078),f(-t*.021),f(t*.0165));gl.uniform4f(U.ob,f(t*.031),f(-t*.036),f(t*.0011),f(t*.0007));
    gl.uniform4f(U.od,Math.max(0,1-(typeof Light!=='undefined'&&Light.dark||0)*1.1),Math.min(1,Math.max(.25,(pc-2)/9)),Math.min(1,Math.max(.35,pc/16)),0)},
};
