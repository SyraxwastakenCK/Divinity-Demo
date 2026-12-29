/* ---- src/sim/tongues_east.js ---- */
'use strict';
/* ===== The speech of the east =====
   A ninth tradition of speech (content/tongues.js tells what a tradition is, sim/tongues.js how it is used): short whole syllables, as they are spoken where the sun of a
   world rises. The peoples who speak it build in the manner of the east (easthouse.js). It is at home in mild, green and rainy land, and the further east, the more. */
TONGUES.east={order:'SOV',adj:'before',say:'short syllables, each of them whole, like steps on stone',end:'houses -shi or -ke, peoples -zoku or -min, places -kyo, -mura or -shan',e:'',
  E:'yamat hansei goryo sillan bekje jomen yayoi shangu tangen minyue kumaso azuma ryukai chosen',
  L:`people renmin/tamiya speech yanwa/kotoba water shuimen/mizu fire huoyan/hinoko sun taiyo/nichi moon yuelan/tsuki sky tianyu/sora earth dizen/tochi river jiangu/kawa lake hupo/mizumi sea haiyan/umi mountain shanren/yama
   hill lingpo/oka forest senlin/mori tree shumo/kinoe stone yanshi/ishi snow suye/yuki grass caolan/kusa deer lushen/shika wolf langya/okami bear shongu/kuma bison yeniu/yagyu boar yezhu/inoshi hare tuzi/usagi
   bird niaoyu/tori fish yuling/sakana hunt liema/kari spear chiang/yari home jiayan/yado camp yingdi/jinya mother muchin/haha father fuchin/otosa child haizi/kodomo elder laozen/okina chief wangji/tono spirit linghun/tama
   death siwen/shigo life shengmi/inochi red hongse/akane white baiyu/shiro black heishan/kuro green luyin/midori gold jinhua/kogane great daiyun/ohki old gulao/furui new shinya/arata high gaoran/takai deep shenyu/fukai
   cold hanleng/samui warm nuanhe/atatai strong kangli/tsuyo swift suhua/hayai wise zhihui/satoshi dawn liming/akebono night yewan/yoru storm baofeng/arashi rain yulin/amemi star shingyu/hoshi blood hongji/chishio
   bone gutou/hone salt yanhai/shio spring chuanshi/izumi god shenling/kami holy shengde/mikoto pray chidao/inori grave muling/haka gift liwu/okuri feast yanhui/utage soul hunpo/reikon dream mengyu/yume`,
  S:[[/sh/g,'s','sh > s'],[/ts/g,'ch','ts > ch'],[/^k/g,'g','k > g at the start'],[/r/g,'l','r > l'],[/n$/g,'ng','final n > ng'],[/^h/g,'f','h > f at the start'],[/zh/g,'j','zh > j']]};
TONGUE_GIVEN.east={A:'haru taka yoshi nobu masa hide kage sada shen yun jin wei tai kang ryu ken shu min akira toshi kiyo michi naga hiro song liang bo chun seo jun'.split(' '),M:'ro to nori mitsu hiko shige wen ming hao long feng zan suke tomo yasu han'.split(' '),F:'ko mi na ka yue lan mei hua ling hime rin ying yo ha'.split(' ')};
TONGUE_STYLE.east='open';TONGUE_SHAPE.east={CV:6,CVC:3,V:1};
TONGUE_END.east={m:'ro',f:'ko',clan:'shi',place:'kyo',plural:'tachi',god:[['no','jin'],['hime','mi']]};
TONGUE_PLACE.east={suf:{river:['gawa','jiang'],lake:['ike','ko'],sea:['hama','ura','tsu'],mountain:['yama','shan','mine'],hill:['oka','ling'],forest:['mori','lin'],'':['kyo','mura','zhou','jing','sato','to']}};
Object.assign(Tongue,{
  /* how far east a place lies on the map as it is seen (to the right): 0..1; mid(): the middle of the dry land of this world */
  side:(x,y)=>((x-y)/W.N+1)/2,
  mid(){if(this.mW===W&&this.mN===W.N)return this.mV;const N=W.N,A=[];for(let y=2;y<N;y+=5)for(let x=2;x<N;x+=5)if(Folk.ok(x,y))A.push(this.side(x,y));A.sort((a,b)=>a-b);this.mW=W;this.mN=N;return this.mV=A.length<20?.5:Math.max(.4,Math.min(.6,A[A.length>>1]))},
  /* 0 in the west of the world, 1 in its east */
  rise(x,y){return W&&W.N?cl((this.side(x,y)-this.mid()+.06)/.12):0},
  eastward(x,y){const{c,sea,T}=this.land(x,y),g=h=>c[h]||0,cold=cl((.36-T)/.12),hot=cl((T-.66)/.12);return Math.max(.15,1-cold*.8-hot*.4)*(g('forest')*1.1+g('grass')*.9+g('wetland')*1.2+Math.min(sea,.5)*1.3+g('mountain')*.9+g('taiga')*.4+.3)*(.02+4*this.rise(x,y))}});
{const Q=Tongue.weigh;Tongue.weigh=function(x,y){const w=Q.apply(this,arguments);w.east=this.eastward(x,y);return w};
 const C=Tongue.clanName;Tongue.clanName=function(L){if(L.tr!=='east')return C.apply(this,arguments);const c=this.P(L,TONGUE_CLANS),s=this.stem(L,L.lex[c]);return{name:cap(this.tidy(this.put(L.lex[c].length>6?s:L.lex[c],(L.how||[0,0])[1]?'ke':'shi'))),meaning:c}};
 const T=Tongue.tribeName;Tongue.tribeName=function(L,f0){if(L.tr!=='east')return T.apply(this,arguments);const f=f0||'river',w=L.lex[f]||Lang.lex(L,f);return{name:cap(this.tidy(w+((L.how||[0,0])[0]?'min':'zoku'))),meaning:'people of the '+f}}}
