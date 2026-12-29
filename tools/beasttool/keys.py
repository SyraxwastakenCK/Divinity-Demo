import sys;m=__import__(sys.argv[1]);from mposes import *
look([m.F.get(n)[0][60:,:] for n in m.F.LM],'vk.png',7,.5)
