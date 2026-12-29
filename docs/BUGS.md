# Hata defteri
| # | Hata | Sebep | Durum |
|---|---|---|---|
| 1 | Barış içinde takas neredeyse hiç olmuyordu | halkın ihtiyacı her zaman stoktan fazlaydı; fazla mal hesabı hep sıfırdı | düzeltildi: karşılıklı değere göre takas |
| 2 | Çok aktif oyunlarda `flow` çöküyordu | ekonomi ve diplomasi aynı `ledger` alanını kullanıyordu (geliştirme sırasında girdi, yayınlanmadı) | düzeltildi: diplomasi `wrongs` kullanıyor |
| 3 | Elçi ve kâşifler yolda donuyordu | yalnız yolcu ateş yakamıyordu | düzeltildi: yanlarında köz taşıyorlar |
| 4 | Kavga hiç çıkmıyordu | eşikler gerçekte oluşan duyguların üstündeydi | düzeltildi |
| 5 | Küçük kabileler çok kez "itaatsizlik" idamıyla eriyordu | küçük toplulukta idam sıklığı | düzeltildi: 3 yılda en çok bir, küçük kabilede çok ender |
| 6 | Grafikler ilk açılışta yanlış genişlikteydi | yerleşimden önce çizim | düzeltildi |
| 7 | Mobilde dünya kurma ekranının başlığı içerikle çakışıyordu | flex sıralaması | düzeltildi |
| 8 | Sol panel açıkken araç çubuğu küçük haritanın altına giriyordu | iki taraf ayrı hesaplanıyordu | düzeltildi |
| 9 | Kronik, kendi sebebini söyleyen göçü başka olaya bağlıyordu | bağ kuralı fazla gevşek | düzeltildi |
| 10 | Uzun oyunda sekme donuyor, bellek 5 GB'ı aşıyor ve çöküyordu | elçinin mesaj konusu `x` adıyla yolculuğun x koordinatını eziyordu; yol arama "sayı olmayan" hedefte sonsuza dek dönüyordu (geliştirme sırasında girdi, yayınlanmadı) | düzeltildi: konu `arg` adında; geçersiz hedefler artık yol aramaya giremiyor; test: `tests/envoy.js` |
| 11 | Bütün elçiler haritanın sol kenarına yürüyordu | 10 ile aynı sebep (boş konu = x koordinatı 0) | düzeltildi; ayrıca yolculara su tulumu ve mesafeye göre erzak verildi |
| 12 | Tavşan, yaban tavşanı gibi av hayvanları 15 yılda tükeniyor, avcılar ve insanlar aç kalıyordu | son bireyler ölünce tür geri gelemiyordu | düzeltildi: küçük av hayvanları bir iki yılda çevreden döner; büyük türler gerçekten yok olabilir |
| 13 | Bazı dünyalarda her yıl birkaç kuraklık oluyordu | bir günlük kuru toprak yetiyordu | azaltıldı: daha uzun kuru dönem gerekir, aynı bölge 4 yıl dinlenir |
| 14 | Eski yol ve orman resimleri bellekte kalıyordu | yenisi çizilince eskisi bırakılmıyordu | düzeltildi |
| 15 | Yıllar hızla atlanınca bütün yıldırımlar aynı anda çiziliyordu | görsel saat hızlı ilerletmede duruyor | düzeltildi |
| 16 | Yürüyen birlik ırmak ya da kayalık önünde takılıp kalıyordu | askerler yol aramadan düz yürüyordu; hedefe varan asker sonraki adımı almıyordu | düzeltildi: birlik tek bir yolu izler, kopanlar kendi yolunu bulur (iki dünyada bütün halk çiftleri denendi) |
| 17 | Yakın görünen ama dağın ya da körfezin öbür yanındaki halka savaş açılıyordu | yalnız kuş uçuşu uzaklığa bakılıyordu | düzeltildi: yürüyüş yolu çok uzunsa savaş açılmaz |
| 18 | Taşkında kalanlar günlerce yerinde sayıp susuzluktan ölüyordu | her su basmış kare başka bir kaçış yönü veriyordu | düzeltildi: en yakın kuru yere tek yoldan çıkarlar, susayan içer |
| 19 | Su başındaki yırtıcı yüzünden susuzluktan ölenler oluyordu | kişi, kendisini hedef almayan hayvandan da sürekli kaçıyordu | düzeltildi: çok susayan, kendisine yönelmemiş hayvanın yanında içer |
| 20 | Çorak bölgede başlayan halklar açlıktan eriyordu | yalnız kampın hemen çevresine bakılıyordu | düzeltildi: geniş çevre de ölçülür; açlıkta uzak diyara göç edilebilir |

## Bu turda bulunan ve giderilenler
- Tanrının yaratığı yorgunluktan ya da ilk çitte donup kalıyor, avcılar da onu vahşi hayvan sanıp vuruyordu. Artık kendi yolunu yürür; insanlar yalnız çok kötülük etmiş bir yaratığa mızrak çeker.
- Yeni felaket türleri "korkulan toprak" hafızasını çabuk doldurduğu için 90 kişilik kentler yerini bırakıp göçüyordu. Ayakta duran yapılar artık halkı yerinde tutar.
- Rüyada gösterilen yapı, başlanmamış işlerin arkasında yıllarca bekliyor, yeri dolunca sessizce unutuluyordu. Artık öne alınır, yer doluysa yakına kurulur.
- Boş duran yetişkinler, malzeme ya da işçi bekleyen yapıya yardım eder.
- Heyelan ve dev dalga fazla sık ve öldürücüydü.
- Malzemesi hiç gelmeyen yapı, inşaatçı yoksa sonsuza dek bekliyordu; yirmi gün sonra bırakılır.

## Yeni ejderha turunda giderilenler
- Taş dev bir kıyıya gelince takılıp kalabiliyordu; artık suyun kenarından dolaşır.
- Havada daire çizen ejderhanın dönüş açısı boş kalınca konumu bozuluyor, dünya çizilemiyordu; açı artık sıfırdan başlar.
- Ejderhanın altın yığını kendisiyle birlikte yer değiştiriyordu; artık ininde kalır.

## Yaratık ve efekt turunda giderilenler
- Uyurken doğan ejderha görünmüyordu (kare numarası sayı değildi).
- Hortum hiç çizilmiyordu: kimliği yazı olduğu için salınımı sayı çıkmıyordu.
- Açık havada kuyruklu yıldız, tutulma, kanlı ay ve kutup ışığı görünmüyordu: çizildikleri katman hava açıkken saydamlaşıyordu.
- Balıklar ve balinalar önlerindeki dağın üstünde görünebiliyordu.
- İnsanlar dere ya da deniz içindeki posta yatabiliyordu; artık en yakın kuru yer seçilir.
- Yağmurda yürüyenler toz kaldırıyordu; şimdi su sıçrar.
- Kül bulutunun kenarı keskin bir elipsti; bitkilerden kalkan "beyaz çift oval" kelebekler gerçek kelebek oldu.

## Sinematik ve ejderha turunda giderilenler
- Eşikteki karanlık geçildikten sonra bütün dokunuşlar yok sayılıyordu.
- Güneşin yönü ayarlanıyor ama uygulanmıyordu; gezegen hep önden aydınlanıyordu.
- Sinematiğin son karesi, kapanmış bir sahneyi çizmeye çalışıp hata veriyordu.
- Yaşam dalgası büyük dünyalarda ekranı beyaza boğuyordu; genişliği artık haritaya değil hücreye göre.
- Telefonda ilerleme çizgileri düğmelerin üstüne biniyordu.
- `tests/places.js` kurduğu binalara sakin listesi yerine boş nesne yazıyor, oyunun ev düzeni bunda çöküyordu (hata testteydi).
- Ejderhaya haraç anlaşması altını yerinden oynatmadan hazineden siliyordu; artık taşıyıcılar götürür ve yığın büyür.
- Gökten demir düştüğünde ("Iron from the sky") yakındaki ustaya var olmayan bir eser türü yaptırılıyor, simülasyon o anda çöküyordu; artık gök demirinden bir kılıç çıkıyor.
- Halk o an başlayamazsa oyuncunun gösterdiği yapı rüyası iz bırakmadan siliniyordu; artık yeniden denenir, olmazsa enerji geri verilir ve haber yazılır.
- Yoksul halkların neredeyse tamamı ejderhadan yalnızca saklanıyordu; artık yiyecek ve kürk götürebiliyor ve bir süre sonra başka yol arıyorlar.

## Sinematikte çökme
- Bir kare 400 ms'yi aşınca kalite düşürme hiç çalışmıyordu; en zayıf cihaz en ağır görüntüyü çiziyordu. Artık cihazın gücü başta ölçülür, ağır kareler görüntüyü hemen küçültür.
- Bütün müzik ve sesler aynı anda belleğe açılıyordu (yaklaşık 200 MB); artık yalnız oynayan perde ve sonraki açık durur (en çok yaklaşık 70 MB).
- Ekran kartı bağlantıyı koparırsa görüntü donuyordu; artık yeniden kurulur, gelmezse dünya başlar.
- Tarayıcı sayfayı kapatırsa sonraki sefer sinematik hafif biçimde açılır, iki kez olursa kendiliğinden açılmaz; ana menü hangi perdede kaldığını söyler.
- iPhone 15'te VI. perdede, develer görünürken sayfa kapanıyordu. Telefon, çok bellek tutan sayfayı uyarmadan kapatır; ölçülen üç sebep: oyunun görüntüsü V. perdeden sona kadar her karede ekran kartına kopyalanıyordu (toplam 1,3 GB), bütün haritanın ağaç resimleri yakın çekimde de tutuluyordu (177 MB), 120 MB'lık resim metinleri bellekte kalıyordu. Artık telefonda kopyalama yok, eski resimler bırakılıyor (`src/core/lean.js`). Aynı sahnede sayfanın belleği yaklaşık 2050 MB'tan 1430 MB'a indi (Chromium ölçümü; gerçek iPhone'da denenmedi). Test: `node tests/cinema.js f`.
- Rüyada gösterilen yapıya başlanıp da işçiler oraya ulaşamayınca yapı, harcanan enerjiyle birlikte siliniyordu; artık halk iki kez daha kampına yakın bir yerde dener, olmazsa enerji geri verilir.
- Sinematik telefonda bir kez çökünce sonraki her ziyarette düşük çözünürlüklü hafif biçimde oynuyordu, çökme giderilmiş olsa bile. Artık iz sürüm taşır; eski sürümün izi yeni sürümü etkilemez, hafif biçim de eskisinden belirgin biçimde nettir.
- Pil tasarrufundaki telefon saniyede 30 kare gösterdiği için oyun cihazı yavaş sanıp çözünürlüğü boşuna düşürüyordu; artık küçültmek hız kazandırmıyorsa geri verir.

## 200 yıllık koşuda bulunanlar
- Kuraklık hiç bitmiyordu: kuraklık bölgesi, kendisini doğuran havayı yeniden kurutuyor, süresi dolunca aynı yerde hemen yeniden başlıyordu. Karaların yarısı onlarca yıl kurak kaldı, yılda sıfır hasat vardı. Göğün kendi kuraklığı artık göğü kurutmaz, yağmur dönünce biter, aynı bölge dinlenir, alanı dünyanın boyuna göre sınırlıdır.
- Yoksulluk kapanı: yiyecek iki günün altına inince kimse ev, ambar, çömlek ocağı yapmıyor, odun kesmiyordu; ambar olmadığı için yiyecek de artmıyordu. Artık en aç halk bile bir ustasını bu işlere ayırır, çiftçi olgun ekini her şeyden önce toplar.
- Yabani keçi, koyun ve atlar kırk yıl içinde son bireyine kadar avlanıyordu; çobanlık, yün ve saban bütün halklara kapanıyordu. Artık uzak kırlardan ara sıra küçük sürüler gelir, yerleşik halk zamanla daha geniş çevreyi tanır.
- Kamptan yaklaşık on kareden uzaktaki hiçbir yapı bitmiyordu: ustalar yolda vazgeçip geri dönüyordu. Artık yol, işten sayılmaz; uzak şantiyeye yiyecek ve suyla gidilir, gece orada uyunur.
- Kalabalık köyde ocak, demirhane, ambar ve değirmen için yer bulunamıyordu; artık gitgide daha uzakta aranır.
- Takasa gelen elçi, karşı halkın elindekinden fazlasını alabiliyordu; stok eksiye düşüyordu.
- Başka halka katılan ya da haydut olan reis, eski halkının reisi olarak kalıyordu.
- Yatağına ulaşamayan insan bütün gece deniyor, hiç uyumuyordu; artık bir süre sonra bulunduğu yerde uyur.
- Yok olan halkın büyük tapınağı, artık var olmayan bir halka ait görünüyordu; biten tapınak sahipsiz kalır, yarım kalan sökülür.
- Halkı olmayan bir gezgin dev yaratığa saldırınca `War.str` hata veriyor, o adımın kalanı işlenmiyordu; halksız insanın gücü artık kendi gücüdür.
- Eşi olan biri yeniden evlenince eski eşi ona bağlı kalıyor, bir daha evlenemiyordu. Bağ artık iki yandan çözülür; eski kayıtlardaki tek yanlı bağlar kendiliğinden düzelir.
- Yıkılan evde oturanlar bir süre o evin sakini (kimi zaman içinde, görünmez) kalıyordu; ev kalkınca kayıt da silinir.
- Demirhanesi ve cevheri olan köyler onlarca yıl hiç metal dökemiyordu: sur ve onarım işleri demirciyi ocağın başından alıyor, usta sık sık değişiyor, yüz kişilik köyde bile en çok üç kişi odun kesiyordu. Demircinin günü artık ocakta başlar, duvara en son zanaatkârlar çağrılır, oduncu sayısı nüfusla artar.
- Takasçılar yolda açlıktan ölüyordu: azıkları bitince ne yolda ne de konuk oldukları köyde yemek yiyorlardı. Bir dünyada açlıktan ölenlerin neredeyse hepsi onlardı. Artık yola uygun azık alırlar, konuk oldukları köyde doyurulurlar, açık yolda yiyecek ararlar. Aynı kayıtta 8 yıldaki açlık ölümü 19'dan 1'e indi.
- Hem aç hem susuz olan, suyun başında tekrar tekrar içmeye başlayıp hiç bitiremeden ölüyordu (hızlı zamanda). Süresi dolan içme ve yeme artık yeni karardan önce tamamlanır.
- Bölünen halk, suyun karşısındaki bir adacığa kamp kurmaya gönderilebiliyor, kıyıda son çocuğuna kadar açlıktan ölüyordu. Yeni kamp artık yalnızca yürünerek varılabilen yere kurulur; ocağından kopan halk bulunduğu yakada yeni kamp kurar.
- Kalabalık dünyada (3300 kişi) her kişi için her adımda bütün yapılar yeniden taranıyordu; köyde ne olduğu artık iki saniyede bir bakılır. Aynı kayıtta çeyrek yıl 33 saniyeden 23 saniyeye indi.
- Dünyanın kenarından korkan halkların gemileri, tek geçiş orasıysa yine kenardan geçip krakene yakalanıyordu. Korkan halk artık bu yolu seçmez.

## Faz 7.1 sonrası baştan aşağı taramada giderilenler
- Telefonda çökmenin en olası sebebi: uzun süre görünmeyen resimleri bırakan düzen, oyunun yavaşlatılmış görüntü saatine bakıyordu. Ağır bir dünyada, ya da duraklatılmış oyunda, bu saat neredeyse durduğu için hiçbir resim bırakılmıyordu. Artık gerçek zamana bakılır.
- Telefonda her insan, hayvan ve yapı resminin bir de tam boy kopyası tutuluyordu; artık resmin kendisi çizilir.
- Kasabaların boyanmış yol resimleri hiç bırakılmıyordu; telefonda uzun süre görünmeyenler artık bırakılır.
- Resim dosyaları (190 MB metin) açılışta hep birlikte bellekte duruyordu; artık her biri okunur okunmaz tarayıcıya dosya olarak verilir, masaüstünde de. Olmayan yerde kendiliğinden eski yola dönülür.
- Kuleler ve kaleler hiçbir afetten zarar görmüyordu.
- Evini savunanın gücü, komutanların sandığından azdı: %45 şans verilen saldırılar %68 kazanılıyordu. Hesap ile savaş artık birbirini tutuyor (`tests/battle.js g`).
- Bazı dillerde halk adının ortasında İngilizce "the" okunuyordu ("Nimae the Hinae"); yeni dillerde artık olmaz.

## iPhone çökmesi (Ak Geyik gelince): neden ve onarım
- Neden: iPhone tarayıcısı, bir kez çizilen her resmin açılmış hâlini resim durdukça bellekte tutar. Oyun binlerce kareyi bir daha kapatmadığı için bellek oynadıkça büyüyordu; Ak Geyik gibi yeni ve büyük bir canlının kareleri son damla oluyordu. Aynı tarayıcı motorunda ölçülen: açılmış resimler 700–1100 MB.
- Onarım: resimler ancak görünürken açılır, görünmeyince kapatılır (`src/core/lean.js`); büyük resim yaprakları açıldığı anda sayılır ve sınırda tutulur (`src/render/flame_art.js`). Aynı ölçüm artık 30–60 MB. Görüntü eskisiyle karşılaştırıldı, keskinlik aynı.
- Resim ve ses dosyaları metin olarak değil, tarayıcının kendi deposunda dosya olarak durur (`src/shell_head.html`).
- Kara kutu (`src/core/blackbox.js`): oyun yarıda kesilirse bir sonraki açılışta menü bunu söyler, son anın bilgisini verir ve o açılışta daha az bellek kullanır. Görüntü kartı bağlantısı koparsa resimler yeniden yapılır.
- Sınama: `tests/memory.js` (14 denetim). Gerçek bir iPhone'da ölçülmedi; aynı tarayıcı motorunun bilgisayardaki hâlinde ölçüldü.
- Bir kez, yeniden üretilemeyen bir "genişliği 0 olan resim çizildi" hatası görüldü; nedeni bulunamadı, böyle bir çizim telefonda artık atlanır ve sayılır.
- Biraz acıkan ejderha her uyanışında yalnızca ava çıkıyor, bazı dünyalarda otuz yıl başka hiçbir şey yapmıyordu; az açsa artık başka işlere de bakar.

## 29 Aralık çökmesi: bulunanlar ve onarım
- Kesin tek neden kanıtlanamadı (telefon sebebini söylemez); telefonda en olası an: otomatik kayıt. Büyük dünyanın sıkıştırılmış parçaları oyunun her karesinde bir tane alınıyordu; bu makinede 71–90 saniye boyunca dünyanın ikinci kopyası bellekte duruyordu. Artık parçalar beklemeden alınır (oyun sürerken ~11 sn), kayıttan önce görünmeyen resimler bırakılır (`src/sim/savegame.js`, `Lean.rest`).
- Açılışta telefon 6 saniye takılırsa ya da bir dosya bir kez gelmezse oyun bütün ziyaret boyunca eski, çok bellek tutan yola geçiyordu. Artık bekler ve dosyayı yeniden ister (`src/core/lean.js`, `dvGet`).
- Yaratılış panelinde yeni dünya için seçilen boyut, süren dünyanın kaydına yazılıyor, kayıt bir daha açılamıyordu ("its land is incomplete"). Seçim artık ayrı tutulur; bozulmuş kayıtlar açılırken onarılır.
- Sınama: `tests/crash.js a|b`. Gerçek bir iPhone'da denenmedi.

## Kayıtlı dünyaya devam edilemiyordu (29 Aralık)
- Neden (iPhone tarayıcı motoru WebKit'te ölçüldü): tarayıcının kısıtlı deposu dosya türündeki kaydı reddediyor ("Error preparing Blob/File data"), otomatik kayıt bunu sessizce geçiyordu. Normal depoda ise üstüne yazılan bir kaydın eski kopyası tarayıcı kapanana dek bulunamıyordu. Kopan depo bağlantısı da bir daha açılmıyordu.
- Onarım: DEVLOG 116. Oyuncunun kendi telefonundaki kayda buradan ulaşılamaz; hangisinin onda olduğunu kesin bilmiyoruz.

