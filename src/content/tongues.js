/* ---- src/content/tongues.js ---- */
'use strict';
/* ===== Traditions of speech =====
   The land shapes the tongue: a people of the sands speaks otherwise than one of the ice. A tradition has a lexicon (a word for every concept, some with two forms, of which a
   language keeps one), its own way to make the names of persons, houses, peoples and places, its own sound changes and its own order of words. The languages of one tradition
   sound alike and are not the same; those of one family are nearer still. The words lean on real languages, bent and mixed: they are to sound right, not to be right.
     L     concept form/form ...     E  names from which a speech takes its own     e  what is put to it
     S     sound changes [pattern, replacement, how a linguist would write it]
     order, adj   word order; does the adjective stand before the noun
     say   its character, end its endings, for the panel of a people
   How the names are put together stands in sim/tongues.js. New concept in LEX_CONCEPTS: a word in every L here. */
const TONGUES={
sand:{order:'VSO',adj:'after',say:'words that grow from three consonants',end:'women -a, houses al-...-i, peoples Banu',e:'i',
  E:'nabat mahr zufar qedar tarq hadar ghassan lihyan sabir tayman rubal wadan najran sahil',
  L:`people qawm/ahl speech lisan/kalam water mayah/mawrid fire nar/lahab sun shams/duha moon qamar/hilal sky samawa/falak earth ard/turab river nahar/sayl lake ghadir/birka sea bahar/yamm
   mountain jabal/tawd hill tall/rabiya forest ghaba/ayka tree shajar/nakhil stone hajar/sakhr snow thalj/jalid grass ushb/marj deer ghazal/rim wolf dhib/sirhan bear dubb/daysam bison thawr/arkha
   boar khirnis/rattan hare arnab/khuzaz bird tayr/saqr fish samak/hut hunt sayd/qanis spear rumh/harba home dar/bayt camp hayy/manzil mother umm/walida father abu/walid child walad/tifl
   elder shaykh/kabir chief amir/sayyid spirit jinn/tayf death mawt/fana life hayat/umr red ahmar/qirmiz white abyad/bayda black aswad/adham green akhdar/zumrud gold dhahab/tibr great azim/jalil
   old qadim/atiq new jadid/tarif high rafi/shahiq deep amiq/ghawr cold barid/qarris warm dafi/sakhin strong qawi/shadid swift sari/khatif wise hakim/arif dawn fajr/sahar night layl/duja
   storm asifa/zawba rain matar/ghayth star najm/kawkab blood damiya/dimaa bone azm/rimma salt milh/malha spring ayn/yanbu god baal/manaf holy quddas/tahir pray nida/sajiya grave qabr/lahd
   gift hiba/ata feast walima/mawsim soul nafs/muhja dream hulm/ruya`,
  S:[[/q/g,'g','q > g'],[/j/g,'zh','j > zh'],[/dh/g,'z','dh > z'],[/th/g,'t','th > t'],[/ay(?=[^aeiouy]|$)/g,'e','ay > e'],[/aw(?=[^aeiouy]|$)/g,'o','aw > o'],[/a(?=[^aeiou]$)/g,'e','a > e before a last consonant']]},
steppe:{order:'SOV',adj:'before',say:'one kind of vowel through the whole word, endings strung like beads',end:'houses -oglu, peoples -lar or -ler',e:'cha',
  E:'karlan kimar oghur basman kumar tuvan yensey bulgan tardush ediz altar sayan orkhun itil',
  L:`people budun/uruk speech tilmach/sav water suv/chay fire alaz/chakmak sun kun/yaruk moon ay/aydin sky tengiri/kalik earth yersu/toprak river irmak/idil lake naur/kolun sea dengiz/taluy
   mountain altay/kaya hill tepe/bayir forest orman/yish tree terek/kayin stone tash/kurum snow karli/kurtuk grass chim/yayla deer bugu/sigun wolf bori/kurt bear ayuk/apa bison kotuz/buga
   boar azigh/kaban hare tavshan/koyan bird togan/turna fish yayin/sazan hunt avchi/surek spear sungu/chida home yurt/otag camp ordu/konush mother ana/oge father ata/kang child ogul/bala
   elder koja/aksay chief khan/beg spirit iye/arbak death ulum/ulgi life tirig/yashin red kizil/alkan white ak/urung black kara/yagiz green yashil/chagan gold altin/altun great ulug/bayan
   old eski/kadim new yangi/yeni high biyik/uja deep teren/derin cold ayaz/buz warm yilig/kuyash strong alp/berk swift chapar/yugruk wise bilge/kengesh dawn tan/seher night tun/karanu
   storm boran/tipi rain yagmur/yaghish star yulduz/cholpan blood kanli/kirgil bone sungek/omur salt tuz/shor spring bulak/pinar god tengri/ulgen holy iduk/kutlu pray alkish/otug grave korgan/balbal
   gift belek/armagan feast toy/shilen soul ozut/tin dream tush/uyku`,
  S:[[/^y/g,'j','y > j at the start'],[/ch/g,'sh','ch > sh'],[/([aeiou])g$/g,'$1v','final g > v'],[/^k(?!h)/g,'g','k > g at the start'],[/z/g,'r','z > r'],[/^b/g,'p','b > p at the start'],[/^d/g,'t','d > t at the start']]},
north:{order:'SVO',adj:'before',say:'short, heavy words welded into long ones',end:'men -ar or -mund, women -dis or -hild, houses -ing',e:'sk',
  E:'skarn hordan jamt raum halog grenn sogn vestr trond firdar agder rygir varang helsing',
  L:`people thjod/drott speech mal/tunga water vatn/lagar fire eld/brand sun sol/sunna moon mani/skin sky himin/lopt earth jord/mold river elf/straum lake tjarn/vann sea haf/brim mountain fjall/berg
   hill haug/hvol forest skog/vid tree ask/eik stone stein/grjot snow snjo/fonn grass gras/eng deer hjort/elg wolf ulf/varg bear bjorn/bersi bison visund/oxi boar galt/jofur hare heri/hvat
   bird orn/svan fish fisk/lax hunt veid/skot spear geir/spjot home heim/gard camp tjald/bud mother modir/amma father fadir/afi child barn/ungi elder oldung/karl chief jarl/drottin spirit vaett/dis
   death daud/hel life lif/fjor red raud/rjod white hvit/bjart black svart/dokk green gron/graen gold gull/gylt great stor/mikil old gamal/forn new nyr/ung high bratt/hafr deep djup/dal cold kald/frost
   warm varm/heit strong sterk/ramm swift snar/skjot wise vis/frod dawn dag/rodul night natt/nott storm hrid/vedr rain regn/skur star stjarn/leift blood blod/dreyr bone bein/horn salt salt/saltar
   spring keld/brunn god tyr/regin holy helg/vigd pray bidja/blot grave grof/kuml gift gjof/gava feast veizla/jol soul hug/sal dream draum/svefn`,
  S:[[/th/g,'t','th > t'],[/hv/g,'kv','hv > kv'],[/ei/g,'e','ei > e'],[/au/g,'o','au > o'],[/sk/g,'sh','sk > sh'],[/d$/g,'t','final d > t'],[/fj/g,'fi','fj > fi']]},
woods:{order:'VSO',adj:'after',say:'soft consonants, and vowels that lean upon each other',end:'men -an or -wyn, women -wen or -na, houses Mac-',e:'eg',
  E:'brigan dervan ordov caled silur demet icen carvet damnon tavis arvern coran vellan elmet',
  L:`people tud/pobal speech iath/labar water dur/isca fire tan/aedan sun sul/haul moon loran/luan sky nem/nevan earth tir/talam river avon/abar lake lin/loch sea mor/muir mountain mynd/benn hill bryn/dun
   forest coed/drev tree derw/bile stone maen/carreg snow eira/snecht grass gwelt/gort deer carv/eilid wolf bled/faol bear arth/artan bison bual/urus boar torc/baed hare skorn/gerran bird eryr/edan
   fish pysg/brith hunt hela/selga spear gaya/lanc home tref/bal camp dinas/longa mother mam/matra father tad/atir child mab/maccan elder senos/henan chief brenin/vergo spirit skath/anad
   death anku/marv life bew/bith red rud/derg white gwen/vindo black dub/lovan green gwer/uran gold aur/oran great mawr/maran old hen/arsa new newid/nua high uchel/ard deep dowen/domna cold oer/fuar
   warm tesan/brot strong cadarn/tren swift buan/luath wise doeth/drui dawn gwaur/camlan night nos/adaig storm garv/stoirm rain glav/braon star steren/relt blood gwed/cruan bone asgorn/knam
   salt halen/salan spring fynon/tobar god deva/lugan holy glan/neved pray gwedi/urna grave karn/leith gift rodan/anreg feast gwyl/samon soul enaid/anma dream breud/hunell`,
  S:[[/gw/g,'v','gw > v'],[/w/g,'v','w > v'],[/c(?!h)/g,'k','c > k'],[/th/g,'dh','th > dh'],[/ae/g,'e','ae > e'],[/^t(?!h)/g,'d','t > d at the start'],[/o(?=[rln])/g,'u','o > u before r, l, n']]},
rivers:{order:'SVO',adj:'before',say:'clear vowels between soft hushing sounds',end:'men -mir or -slav, women -mira or -slava, houses -ovich',e:'ski',
  E:'polan drevan sever radim vyatin dulen morav tiver volin ratar goplan slezan obodr lusan',
  L:`people lyud/rod speech rech/slovo water voda/vodna fire ogan/zhar sun yar/sunca moon mesec/luna sky neb/blask earth zemla/pole river reka/struga lake ozer/pleso sea more/pomor mountain gora/planin
   hill holm/breg forest les/bor tree dub/lipa stone kamen/skala snow sneg/vyuga grass trava/lug deer yelen/los wolf volk/vuk bear medved/mechan bison zubr/tur boar vepr/kaban hare zayec/rusak
   bird sokol/orel fish riba/osetr hunt lov/gon spear kopye/suliz home dom/dvor camp stan/tabor mother mati/mayka father otec/tatko child dete/chado elder starec/dedin chief knez/voivod spirit vila/navy
   death smert/moran life zhivot/zhiva red cherven/ryzh white bel/belan black chern/voron green zelen/yasen gold zlat/zolot great velik/veli old star/davni new nov/novi high visok/gorni deep glubok/dolni
   cold studen/moroz warm topli/tepel strong silen/krepk swift bistr/skor wise mudr/vesht dawn zora/svit night noch/polnoch storm burya/grom rain dozhd/liven star zvezd/danica blood krov/rudan bone kost/rebr
   salt slan/solan spring vrelo/izvor god div/svarozh holy svet/svyat pray mola/molba grave kurgan/mogil gift dar/podar feast pir/kolyad soul dusha/dih dream sanya/drem`,
  S:[[/g/g,'h','g > h'],[/ch/g,'ts','ch > ts'],[/zh/g,'z','zh > z'],[/ya/g,'e','ya > e'],[/v$/g,'w','final v > w'],[/^o/g,'vo','o > vo at the start'],[/i(?=[^aeiou])/g,'y','i > y']]},
coast:{order:'SOV',adj:'before',say:'many light syllables, and a hiss at the end',end:'men -andros or -ias, women -andra or -ia, houses -ides',e:'ike',
  E:'argol lakon arkad aiol thessal epir korinth karyat melian rhodan kyren naxon samian delian',
  L:`people laos/demos speech logos/glossa water hydor/neron fire pyra/phlox sun helios/phaen moon selene/mene sky ouranos/aither earth gaia/chthon river potamos/rheon lake limne/lakos sea thalassa/pelagos
   mountain oros/akra hill lophos/bounos forest hyle/drymos tree dendron/drys stone lithos/petra snow chion/niphas grass poia/leimon deer elaphos/dorkas wolf lykos/lykaon bear arktos/arkas
   bison tauros/bonas boar kapros/khoiros hare lagos/ptokas bird aetos/ornis fish ichthys/thynnos hunt agra/thera spear doryx/aichme home oikos/hestia camp skene/stratos mother metra/maia father patros/pappos
   child teknon/koros elder geron/presbys chief archon/anax spirit daimon/pneuma death thanatos/moira life bios/zoe red pyrros/erythros white leukos/argos black melas/kelain green chloros/prasinos
   gold chrysos/chrysa great megas/makar old palaios/archaios new neos/kainos high hypsos/akros deep bathys/koilos cold krios/krymos warm thermos/theros strong alkimos/krateros swift okys/thoas
   wise sophos/metis dawn eos/orthros night nykta/hesperos storm thyella/lailaps rain ombros/hyetos star aster/astra blood haima/ichor bone osteon/ostra salt halme/halys spring krene/pegai god theos/dias
   holy hieros/hagnos pray euche/lita grave taphos/tymbos gift doron/dosis feast heorte/thalia soul psyche/thymos dream oneiros/hypnos`,
  S:[[/ph/g,'f','ph > f'],[/th/g,'t','th > t'],[/ch/g,'k','ch > k'],[/y/g,'i','y > i'],[/ai/g,'e','ai > e'],[/ou/g,'u','ou > u'],[/e$/g,'a','final e > a']]},
south:{order:'SVO',adj:'after',say:'open syllables, and a beginning that tells what kind of thing it is',end:'peoples Wa- or Ama-, houses Kwa-, places Ki- or -ni',e:'',
  E:'lundo zamba rwenda tongo mbunda yombe sukumo chewa ganda makonde shambala luvale nyamwe tumbu',
  L:`people watu/bandu speech limi/ndaka water manzi/maji fire moto/mulilo sun jua/zuba moon mwezi/nyedzi sky mbingu/langa earth nchi/dongo river mto/lwanga lake ziwa/nyanja sea pwani/lwandu mountain mlima/ntaba
   hill kilima/tunda forest msitu/dondo tree mtende/muri stone jiwe/bwela snow thewa/barafu grass nyasi/soko deer swala/pala wolf mbweha/fisi bear dubwa/kombe bison nyati/mbogo boar ngiri/gurube
   hare sungura/kalulu bird ndege/kwazi fish nsomba/samba hunt winda/sakata spear mkuki/tumo home nyumba/kaya camp boma/kambo mother mama/maiko father baba/tata child mwana/toto elder mzee/mukuru
   chief mfalme/kosi spirit mzimu/pepo death kifo/rufu life uzima/moyo red bomvu/tsuku white elupe/tuba black yeusi/fipa green jani/luhla gold shaba/ndarama great kuu/kulu old kale/dala new pya/tsha
   high juu/phezu deep kina/ndani cold zizi/pepho warm joto/fudu strong nguvu/simba swift mbio/sheshe wise njere/zinga dawn macheo/cheche night usiku/bwiza storm tufa/zuluma rain mvua/nvula star nyota/thandi
   blood gazi/mwaza bone mfupa/thambo salt munyu/chumvi spring sima/chemba god mulungu/leza holy takati/takata pray omba/lomba grave shinda/bira gift tunuka/sipo feast ngoma/karamu soul moya/nafasi dream ndoto/pupa`,
  S:[[/l/g,'r','l > r'],[/z/g,'dz','z > dz'],[/sh/g,'s','sh > s'],[/^mb/g,'b','mb > b at the start'],[/^nd/g,'d','nd > d at the start'],[/k(?=[ei])/g,'ch','k > ch before e, i'],[/b(?=[aeiou])/g,'v','b > v before vowels']]},
isles:{order:'VSO',adj:'after',say:'hardly more than vowels, like waves upon a reef',end:'peoples Ngati or Kai, houses Ati-, places Wai-, Motu or Hana-',e:'reo',
  E:'havai rapano tahiri samoro tongari marque niuato raiate manihi tokela rarotu mangare aituta fakao',
  L:`people tangata/tama speech reo/olelo water wai/vaitu fire ahi/afi sun tera/lahui moon marama/mahina sky rangi/lani earth fenua/honua river awa/wailu lake roto/loko sea moana/tai mountain maunga/mauna
   hill hiwi/puu forest wao/nahele tree rakau/laau stone pohatu/toka snow huka/hauke grass mati/weri deer tiare/kihi wolf kuri/ilio bear umaru/pea bison puha/kauha boar poaka/puaa hare lapaki/rapeti
   bird manu/kiwa fish ika/ulua hunt kimi/alualu spear tao/ihe home kainga/hale camp puni/pahu mother maia/wahea father makua/tamaru child tamaiti/keiki elder kaumatu/kupuna chief ariki/alii spirit wairua/mana
   death matea/pohe life ora/ola red kura/ula white tea/kea black pango/uli green karika/omao gold aureka/kula great nui/loa old tahito/kahiko new hou/fou high teite/luna deep honu/hohonu cold anu/makari
   warm mahana/vela strong kaha/ikaika swift tere/holo wise mohio/iaka dawn ata/wanao night poa/anoa storm tupa/marangai rain uata/ualei star whetu/hoku blood toto/koko bone iwi/ivi salt tote/taitai
   spring puna/mapuna god atua/tane holy tapu/kapu pray karakia/pule grave urupa/tanu gift koha/makana feast hakari/pahina soul uhane/aroa dream moeata/moemoe`,
  S:[[/t/g,'k','t > k'],[/r/g,'l','r > l'],[/w/g,'v','w > v'],[/ng/g,'n','ng > n'],[/f/g,'h','f > h'],[/wh/g,'f','wh > f'],[/^h/g,'','initial h lost']]},
};
/* the names of persons. sand: three consonants and the patterns they are poured into (1 2 3); the others: a beginning and an end (south and isles: with something between) */
const TONGUE_GIVEN={
sand:{R:'r.sh.d s.l.m k.r.m z.h.r n.s.r t.r.q s.f.r q.m.r sh.m.s n.j.m b.r.q m.l.k f.r.s gh.z.l w.r.d j.m.l kh.l.d j.b.r sh.r.f n.z.r l.t.f f.h.d b.d.r s.h.r r.b.h n.d.r w.l.d y.s.r m.r.w r.f.q gh.l.b q.s.m h.k.m s.b.r n.w.r sh.h.b r.m.z b.sh.r d.r.s f.d.l z.r.q s.m.r q.b.s r.h.b w.q.r m.z.n n.b.l kh.z.r j.w.d gh.s.n f.l.h r.y.n z.b.r h.t.m d.r.r sh.k.r t.m.r n.h.l h.r.th z.y.n s.r.j'.split(' ').map(r=>r.split('.')),
  M:['1a2i3','1a2i3','1a22a3','ma12u3','1a23an','1u2ay3','a12a3','1i2a3','1a23un','1a2u3'],F:['1a2i3a','1a23a','1u2ay3a','1a23iya','1a2a3','ma12u3a','1a23ana','1a2a3a','1i23a','1u2a3']},
steppe:{A:'al ay ak kara tugh bay er kut tur toy alp arslan tan il bars bori kun temir kok bilge altin sung mengu kapgan tok ilter bugra saru urug yagan ozan ulu'.split(' '),M:'tay han bek bars temir tekin boga shad alp kan mir dash chi tugan bolat sor gun turan'.split(' '),F:'bike gul chichek sulu lin ana sin gune seren tolun say yaruk kiya aru sena tamga'.split(' ')},
north:{A:'thor ulf bjorn sig gunn eiv har svein ing arn ketil ras rod hall stein frey hild ragn stig dag vig geir grim orm kol snor alf ey bryn sol tor var'.split(' '),M:'mund vald ar leif rik geir finn grim dan var gard kel bjorn stein thor brand ulf vind'.split(' '),F:'hild dis run gerd borg frid veig unn laug vor ny rid a stina'.split(' ')},
woods:{A:'bran cad gwyn arth con fin aed mael lug owa tal rhy mor der cun nia bre car eog dun kyn tre ria sen ael bel kell tor lian madr'.split(' '),M:'an or wyn gan doc ach ric lan vor nach gal ean ett lach mar eg'.split(' '),F:'wen id na eth iona lis ven ra wynna eil ann ella une yth'.split(' ')},
rivers:{A:'rado miro bori yaro svyato vladi stani dobro brati vele zdeni lyubo mili vito zhivo tverdi gosti ostro vsevo yasno zlato luto kazi mstis budi tomi domo vyache prede lesti'.split(' '),M:'mir slav bor gost polk dan vit rad voy mil rog tech han zar'.split(' '),F:'slava mira dana rada vita lyuba nega mila zora yana ruta sha'.split(' ')},
coast:{A:'lys andr kall phil nik arist kle theod hipp xen epi tim pol thras eur dio meg ag ikar lyk alk kass pel ther mel ant leon kor myr phaid'.split(' '),M:'andros ias ippos emon okles anor enes ion imachos ides aros eus on akis istos'.split(' '),F:'andra ia ippe ione okleia anthe ine issa ero ope eia ete ora ysa'.split(' ')},
south:{A:'ka mwa ta ndu che ba lu zu mbe nya ku si jo ma o a wa tsha ngo le the du'.split(' '),B:'ta li mba nda ra nga zi lo bu ngo wa me le ka'.split(' '),M:'ni ri la to zi nji mbo nde se ku ro du'.split(' '),F:'na ya sha wa ndi leka swa ma lisa ne sa ti'.split(' ')},
isles:{A:'ka ma ta le ha ra te ke ti ho wa ru na hi pa ari vai mo lo o'.split(' '),B:'na li wa re hi ka mo tu le ra nu ma ko'.split(' '),M:'ku to ne hu rau nui tane oa roa kai maka loa'.split(' '),F:'ni lea moe hine ia ra lani nea lua ina ata mea'.split(' ')},
};
