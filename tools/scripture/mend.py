"""Takes small scrawls that look like signatures out of finished drawings: python3 mend.py <png dir> [keys]. Boxes are x0,y0,x1,y1 in the full drawing."""
import sys,os,shutil,cv2,numpy as np
def keep(f):   # the drawing as it came is kept in ../raw
    r=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(f))),'raw',os.path.basename(f));os.makedirs(os.path.dirname(r),exist_ok=True)
    if not os.path.exists(r):shutil.copy2(f,r)
B={'sword_2':[(1343,880,1376,913)],'after_1':[(1322,871,1376,912)],'after_2':[(1027,770,1084,802),(993,796,1019,812),(1344,887,1363,908)],
'wolf_1':[(1296,866,1378,913)],'beast_1':[(1344,888,1364,909)],'siege_1':[(110,896,136,920)],
'bear_1':[(1345,888,1361,904)],'crown_d1':[(1345,879,1380,902)],'first_2':[(1342,886,1361,903)],'serpent_1':[(1344,887,1363,907)],'siege_d1':[(1345,888,1372,909)],
'people_1':[(1335,882,1376,912)],'out_2':[(1335,881,1374,911)],'wolf_2':[(200,643,219,709)],'free_2':[(1034,775,1116,799)],'ship_1':[(1324,882,1376,913)],
'pirate_2':[(1343,882,1377,912)],'age_hope':[(1333,876,1375,909)],'age_sun':[(1345,890,1363,909)],'holy_1':[(1345,881,1376,904)],'age_tears':[(1320,875,1378,912)],
'people_1':[(1346,882,1376,903)],'siege_2':[(1325,868,1398,915)],'plague_1':[(1334,878,1376,903)],'free_1':[(1334,876,1375,905)],'dark_2':[(1274,870,1376,913)],'age_moon':[(1329,876,1375,913)],
'age_chaos':[(1317,884,1373,913)],'age_ash':[(1344,880,1375,913)],'age_sorrow':[(1332,874,1376,906)],'eclipse_1':[(1343,878,1375,913)],'meteor_1':[(1331,876,1375,913)],'oath_1':[(1345,880,1373,903)],'plague_d1':[(1016,856,1170,895)],
'war_f':[(1346,882,1376,906)],'ship_2':[(1325,876,1376,916)],'days_1':[(1333,880,1378,904)],'many_2':[(1331,866,1376,902)],
'maker_f':[(176,860,210,908)],'preach_m':[(1020,858,1146,898)],'redmoon_1':[(1346,890,1372,914)],'age_ice':[(1376,460,1402,502)]}
# the same small speck in the sky, left by the paper of the pattern
SPECK=(960,104,984,130)
# a small thing that does not belong there is covered with a piece of the same ground, taken dx,dy beside it
C={'age_sorrow':[(752,470,800,546,0,-84)],'plague_d1':[(1070,448,1108,492,0,52)],'days_1':[(1148,686,1218,752,68,0),(1164,690,1226,746,58,16)]}
B.update({'sword_4':[(1314,864,1380,904)],'after_3':[(1348,882,1374,902)],'altar_3':[(1333,878,1375,912)],'bad_2':[(1346,878,1376,912)],'bad_3':[(1345,880,1372,912)],'bad_4':[(1344,886,1358,912)],'chain_3':[(1331,875,1375,914)],'comet_1':[(1345,876,1374,908)],
'crown_3':[(1327,874,1376,912)],'crown_4':[(1348,890,1363,912)],'crown_5':[(1344,888,1362,911)],'crown_6':[(1324,881,1376,906)],'crown_d2':[(1331,880,1376,912)],'fall_3':[(1297,878,1376,914)],'fall_4':[(1331,877,1375,912)],
'fall_6':[(1344,878,1374,912)],'free_4':[(1345,880,1374,912)],'out_4':[(1331,877,1375,912)],'people_5':[(1276,870,1377,912)],'pirate_3':[(1325,876,1375,914)],'pirate_4':[(1340,876,1376,904)],'plague_3':[(1331,877,1375,914)],
'sword_3':[(1322,879,1375,912)],'sword_5':[(1345,880,1374,912)],'walk_f':[(1346,882,1362,908)],'war_m':[(1344,880,1375,912)],'wisdom_2':[(1344,876,1376,912)],'wisdom_5':[(1346,880,1375,904)],'writer_f':[(1340,824,1376,854)],'crown_d3':[],'out_3':[]})
C.update({'comet_1':[(290,604,356,646,72,0)],'crown_d3':[(1184,84,1224,122,-50,0)],})
# the same, but laid over it with soft edges, where something dark stands close by
D={'out_3':[(314,480,356,538,130,0),(638,478,702,544,-70,0)],'pirate_4':[(1350,872,1384,912,38,4)]}
def speck(f):
    a=cv2.imread(f);x0,y0,x1,y1=SPECK;g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)[y0:y1,x0:x1];h=cv2.medianBlur(g,21).astype(int);d=(h-g>9);n=int(d.sum())
    if a.shape[:2]!=(960,1536) or n<3 or n>120 or d[0].any() or d[-1].any() or d[:,0].any() or d[:,-1].any():return 0
    m=np.zeros(a.shape[:2],np.uint8);m[y0:y1,x0:x1]=d*255;keep(f);cv2.imwrite(f,cv2.inpaint(a,cv2.dilate(m,np.ones((5,5),np.uint8)),4,cv2.INPAINT_TELEA));return 1
if sys.argv[2:]==['speck']:
    print([f for f in sorted(os.listdir(sys.argv[1])) if f[:-4] not in('dragon_1','begin_2','first_1') and speck(sys.argv[1]+'/'+f)]);sys.exit()
for k in(sys.argv[2:] or B):
    f=sys.argv[1]+'/'+k+'.png';keep(f);a=cv2.imread(f);m=np.zeros(a.shape[:2],np.uint8);g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(int)
    for x0,y0,x1,y1 in B[k]:
        c=g[y0:y1,x0:x1];bg=cv2.medianBlur(c.astype(np.uint8),21).astype(int);m[y0:y1,x0:x1]=((bg-c)>9)*255
    m=cv2.dilate(m,np.ones((3,3),np.uint8));a=cv2.inpaint(a,m,4,cv2.INPAINT_TELEA)
    for x0,y0,x1,y1,dx,dy in C.get(k,[]):
        p=a[y0+dy:y1+dy,x0+dx:x1+dx].copy();a=cv2.seamlessClone(p,a,np.full(p.shape[:2],255,np.uint8),((x0+x1)//2,(y0+y1)//2),cv2.NORMAL_CLONE)
    for x0,y0,x1,y1,dx,dy in D.get(k,[]):
        h,w=y1-y0,x1-x0;e=np.zeros((h,w),np.float32);e[5:-5,5:-5]=1;e=cv2.GaussianBlur(e,(0,0),2.4)[...,None];a[y0:y1,x0:x1]=(a[y0:y1,x0:x1]*(1-e)+a[y0+dy:y1+dy,x0+dx:x1+dx]*e).astype(np.uint8)
    cv2.imwrite(f,a)
