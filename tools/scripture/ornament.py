"""The ornament of the Holy Book's leaves, drawn by reckoning: python3 ornament.py > src/ui/scripture_ornament.js
   vine   a frame in nine pieces (300 x 300, 60 deep): a running ivy stem with gold leaves, blue and red flowers and gold dots on hair lines, as in the
          margins of old books of hours, and a bar of gold, blue and red on its inner side
   band   the head piece over a chapter: the same stem between two bars
   fil    the white penwork on the ground of an initial letter"""
import math,sys
G,GD,B,R,N='#d9a62e','#7a4d12','#2b4f8f','#a8281c','#4a2a10'
f=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def leaf(x,y,a,s,c,o=GD):
    """a three-pointed ivy leaf with its stalk at x,y, looking along a"""
    P=[(0,0),(-.35,.45),(-1.05,.5),(-.62,.95),(-.7,1.35),(-.25,1.3),(0,2),(.25,1.3),(.7,1.35),(.62,.95),(1.05,.5),(.35,.45)]
    ca,sa=math.cos(a-math.pi/2),math.sin(a-math.pi/2)
    return'<path d="M'+'L'.join(f(x+s*(p*ca-q*sa))+' '+f(y+s*(p*sa+q*ca)) for p,q in P)+f'z" fill="{c}" stroke="{o}" stroke-width=".7" stroke-linejoin="round"/>'
def curl(x,y,a,d,s):
    """a tendril from x,y that rolls itself up; where it ends"""
    P=[];px,py=x,y;st=s
    for i in range(15):
        P.append((px,py));a+=d*(.16+i*.035);px+=math.cos(a)*st;py+=math.sin(a)*st;st*=.93
    return'M'+'L'.join(f(u)+' '+f(v) for u,v in P),px,py,a
def flower(x,y,r,c):
    o=''.join(f'<circle cx="{f(x+r*math.cos(k*math.pi*.4-1.57))}" cy="{f(y+r*math.sin(k*math.pi*.4-1.57))}" r="{f(r*.72)}" fill="{c}"/>' for k in range(5))
    return f'<g stroke="{N}" stroke-width=".6">{o}<circle cx="{f(x)}" cy="{f(y)}" r="{f(r*.55)}" fill="{G}"/></g>'
def run(x0,n,y0,amp,per,hi,lo):
    """the stem along x with what grows on it; hi and lo: how far up and down it may reach"""
    st='';top=''
    L=[(x0+per*n*i/(40*n),y0+amp*math.sin(2*math.pi*i/40)) for i in range(40*n+1)];st+='M'+'L'.join(f(u)+' '+f(v) for u,v in L)
    for k in range(2*n):
        x=x0+per*(k*.5+.04);up=k%2==0;y=y0+amp*math.sin(2*math.pi*(k*.5+.04));p,ex,ey,a=curl(x,y,(.5 if up else -.5),(1 if up else -1)*-1.15 if 0 else (-1.15 if up else 1.15),per*.075)
        st+=p;c=[B,R][(k//2+k)%2];top+=flower(ex,ey,per*.032,c)
        for t,sg in((.16,1),(.3,-1)):
            u=x0+per*(k*.5+t);v=y0+amp*math.sin(2*math.pi*(k*.5+t));d=-1.57*sg*(1 if up else -1);top+=leaf(u,v,d+.35,per*.062,G if sg>0 else '#4f7a4a' if k%2 else G)
        for t in(.05,.25,.42):
            u=x0+per*(k*.5+t);v=(hi if (k+int(t*10))%2 else lo);w=y0+amp*math.sin(2*math.pi*(k*.5+t))
            if abs(v-w)>7:st+=f'M{f(u)} {f(w)}Q{f(u+3)} {f((v+w)/2)} {f(u)} {f(v)}';top+=f'<circle cx="{f(u)}" cy="{f(v)}" r="1.7" fill="{G}" stroke="{GD}" stroke-width=".5"/>'
    return st,top
def bar(x,y,w):
    """gold with blue and red laid in turn"""
    o=f'<path d="M{x} {y}h{w}" stroke="{GD}" stroke-width="6.4"/><path d="M{x} {y}h{w}" stroke="{G}" stroke-width="5"/>'
    n=round(w/30)
    for i in range(n):o+=f'<path d="M{f(x+w/n*(i+.16))} {y}h{f(w/n*.68)}" stroke="{[B,R][i%2]}" stroke-width="2.6"/><path d="M{f(x+w/n*(i+.28))} {f(y-.4)}h{f(w/n*.44)}" stroke="#fff" stroke-opacity=".55" stroke-width=".6"/>'
    return o
def side():
    st,top=run(60,2,26,7,90,5,45);return f'<path d="{st}" fill="none" stroke="{N}" stroke-width="1"/>{top}{bar(60,55,180)}'
def corner():
    o=f'<path d="M26 58V40Q26 26 40 26H60" fill="none" stroke="{N}" stroke-width="1"/>'
    for a,c in((-2.36,G),(-1.2,B),(-3.5,B),(.35,G),(1.22,G)):o+=leaf(26+5*math.cos(a),26+5*math.sin(a),a,6.4,c)
    o+=flower(26,26,5,R)
    o+=f'<path d="M52 60V52H60" fill="none" stroke="{GD}" stroke-width="6.4"/>'.replace('M52 60V52H60','M55 63V55H63')+f'<path d="M55 63V55H63" fill="none" stroke="{G}" stroke-width="5"/>'
    return o+f'<path d="M55 48.500l6.500 6.500-6.500 6.500-6.500-6.500z" fill="{R}" stroke="{G}" stroke-width="1.400"/>'
def vine():
    s,c=side(),corner();return'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">'+''.join(f'<g transform="rotate({a} 150 150)">{s}</g>' for a in(0,90,180,270))+''.join(f'<g transform="rotate({a} 150 150)">{c}</g>' for a in(0,90,180,270))+'</svg>'
def band():
    st,top=run(20,4,26,8,90,10,42);return f'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="52" viewBox="0 0 400 52"><path d="{st}" fill="none" stroke="{N}" stroke-width="1"/>{top}{bar(0,48,400)}</svg>'
def fil():
    o=''
    def spiral(cx,cy,r,a0,d,n=2.1):
        P=[]
        for i in range(46):
            t=i/45;a=a0+d*t*n*2*math.pi;q=r*(1-t*.86);P.append((cx+q*math.cos(a),cy+q*math.sin(a)))
        return'M'+'L'.join(f(u)+' '+f(v) for u,v in P),P
    for sx,sy in((1,1),(-1,1),(1,-1),(-1,-1)):
        p,P=spiral(27,27,18,-.8,1);q=f'<path d="{p}"/>'
        for k in(4,10,16,23):
            u,v=P[k];a=math.atan2(v-27,u-27);q+=f'<path d="M{f(u)} {f(v)}q{f(4*math.cos(a-.5))} {f(4*math.sin(a-.5))} {f(7*math.cos(a+.25))} {f(7*math.sin(a+.25))}q{f(-4*math.cos(a+.9))} {f(-4*math.sin(a+.9))} {f(-7*math.cos(a+.25))} {f(-7*math.sin(a+.25))}" fill="#fff" fill-opacity=".3"/>'
        q+=f'<circle cx="{f(P[-1][0])}" cy="{f(P[-1][1])}" r="2" fill="#fff" fill-opacity=".8"/>'
        o+=f'<g transform="matrix({sx} 0 0 {sy} {0 if sx>0 else 100} {0 if sy>0 else 100})">{q}</g>'
    o+='<path d="M4 4h92v92h-92z"/>'+''.join(f'<circle cx="{x}" cy="{y}" r="1.3" fill="#fff"/>' for x in(50,) for y in(12,50,88))+''.join(f'<circle cx="{x}" cy="50" r="1.3" fill="#fff"/>' for x in(12,88))
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><g fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1">{o}</g></svg>'
if __name__=='__main__':
    q=lambda s:s.replace('"',"'").replace('#','%23').replace('<','%3C').replace('>','%3E')
    print('/* ---- src/ui/scripture_ornament.js ---- */\n/* made by tools/scripture/ornament.py: the ivy frame, the head piece and the penwork of the initials, as pictures for the style sheet */')
    print('const SB_ORN={'+',\n'.join(f'{k}:"data:image/svg+xml,{q(v())}"' for k,v in(('vine',vine),('band',band),('fil',fil)))+'};')
