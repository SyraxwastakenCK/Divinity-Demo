# Faz 7, 8 ve 9: son rapor

Buradaki sayılar bu bilgisayarda yapılan sınamalardan ve kendi başına yürüyen dünyalardan alındı. Gerçek bir iPhone'da ölçüm yapılmadı.

## Faz 7: diplomasi, ticaret, jeopolitik

**Önceden var olanlar:** savaş, ittifak, vasallık, elçiler, hak iddiaları, kervanlar, gemi ticareti, vakayiname. Hiçbiri silinmedi, hepsinin üstüne kuruldu.

| Bölüm | Eklenen | Dosya |
|---|---|---|
| 7.1 | İki halkın birbirini ayrı ayrı görmesi, hatırlaması, itibar | `relations.js` |
| 7.2 | On üç tür antlaşma: koşul, süre, fesih, ihlal | `treaties.js` |
| 7.3 | Arz, talep, değişen fiyat, yerleşimin geçim kaynağı | `supply.js` |
| 7.4 | Kalıcı ticaret yolları | `routes.js` |
| 7.5 | Gümrük, ambargo, ekonomik bağımlılık | `commerce.js` |
| 7.6 | Toprağın değeri, sınırlar, nüfuz alanları | `geopolitics.js` |
| 7.7 | Hükümdarın amaçları ve gerekçeli kararı | `policy.js` |
| 7.8 | Göç ve kültür alışverişi | `migration.js`, `exchange.js` |
| 7.9 | Dünya kitabı, aç dosta yardım | `worldbook.js`, `succour.js` |

**Üç kez kontrol**
1. 76 sınama: 69'u geçti, 7'sinin nedeni bulundu (sınamanın kendisi ya da şans).
2. 288'lik adalar dünyası 120 yıl, eski kayıt 185. yıla kadar, 384'lük anakaralar 120 yıl. Gerçek bir hata çıktı: köle efendisi, ulaşamadığı bir kaçağın peşini hiç bırakmıyordu. Onarıldı.
3. Yeni bir anakara dünyası 121 yıl (2039 kişi, 45 halk): hata yok.

**Bilinen sınırlar:** Yardım yalnız karadan gider. Denizin sahibi yoktur. Bir halkın aynı anda tek amacı olur. Pazar uğruna savaş yalnız kurulmuş sınamada görüldü. Ayrıntılar: `docs/DIPLOMACY.md`.

## Faz 8: toplum, kurumlar, gündelik hayat

**Önceden var olanlar:** kişilik, aile, suç ve hapis, okul ve kütüphane yapıları, yasalar, salgın. Tarih yeni dünyalarda Orta Çağ'da durur; daha ileri çağdaki eski dünyalar çağını korur.

| Bölüm | Eklenen | Dosya |
|---|---|---|
| 8.1 | Sekiz toplum düzeni, sınıflar, toprak sahibi ve kiracı | `society.js`, `housing.js` |
| 8.2 | Yükselme, düşme, borç, dilekçe, ayaklanma, reform | `mobility.js` |
| 8.3 | Dokuz kurum, sekiz hukuk geleneği, on altı yasa, davalar, halk ambarı | `institutions.js` |
| 8.4 | Kişi kişi öğrenme, çıraklık, unutulan sanatlar | `learning.js` |
| 8.5 | On altı gelenek, sanatçılar, altın çağlar | `traditions.js` |
| 8.6 | On bir şehir hizmeti, dört yeni yapı | `civic.js` |
| 8.7 | Planlanan, soruşturulan suç; çeteler; geri dönüş | `order.js` |
| 8.8 | Halk sağlığı ve şifa bilgisi | `health.js` |
| 8.9 | Soylar | `lines.js` |
| 8.10 | Komşuluk, ortak işler, toplumun bütününe bakış | `community.js` |

**Serbest dünyada sayılanlar**
- 14 yılda 552 ev yükseldi, 158'i düştü; 7 reform, 5 protesto, 0 ayaklanma.
- 444 kurum kuruldu, 176'sı kapandı.
- Okuryazarlık %16,5'ten %22,6'ya çıktı.
- 280 suçun 245'i çözüldü, 10'unda yanlış kişi suçlandı.

**Bilinen sınırlar:** Kalabalık eski dünyalarda suç baskısı yüksek, ekmek kıt. Ayaklanma çok seyrek.

## Faz 9: keşif, haritacılık, dünyanın genişlemesi

**Önceden var olanlar:** keşif haritası, yolculuk, gemiler ve deniz haritaları, geçit ve koy gibi noktalar, maden damarları, yollar.

| Bölüm | Eklenen | Dosya |
|---|---|---|
| 9.1 | Her halkın kendi bildiği dünya: duyulmuş, görülmüş, gezilmiş, ölçülmüş | `geoknow.js` |
| 9.2–9.3 | On tür sefer: neden, yol, azık, donanım, risk, kayıplar | `expedition.js` |
| 9.4 | Yirmi tür coğrafi keşif, adı ve etkisiyle | `lands.js` |
| 9.4–9.5 | Çizilen, kopyalanan, eskiyen altı tür harita | `cartography.js` |
| 9.6 | Keşif gemileri | `seaquest.js` |
| 9.7 | Sınır yerleşimleri | `frontier.js` |
| 9.8–9.9 | İlk temas, seyahat kitapları | `contacts.js` |
| 9.10 | Parşömen harita, altı sayfa, tanrının ya da tek halkın bilgisi | `atlas_ui.js`, `explore_ui.js` |

**Bağlandığı yerler:** ticaret yolu, gemi güvenliği, ordunun yürüyüşü, yeni köyün yeri, sınır anlaşmazlığı, diplomatik hafıza, öğrenim ve vakayiname.

**Belgedeki altı hikâye, hiçbir şey kurulmadan yürüyen 288'lik bir dünyada** (81. yıldaki kaydı incelendi). 81 sefer çıktı, 73'ü döndü, 6'sı kayboldu, 25 kişi öldü.

| Hikâye | Görüldü mü |
|---|---|
| A. Verimli vadi | Evet: 5 yer arama seferinin 3'ü iyi toprakla döndü |
| B. Denizde keşif | Evet: 25 deniz seferinin 17'si yeni kıyı ya da halkla döndü; 5 sınır yerleşimi kuruldu, 3'ü tutunamadı |
| C. Aynı kaynak için rekabet | **Bu dünyada hayır.** Tek hak iddiası verimli tarlalar içindi. Maden için rekabeti serbest dünyada görmedim |
| D. Kayıp sefer | Evet: açlıktan, denizde ve kurtlardan ölenler oldu |
| E. İlk temas | Evet: 51 ilk temas |
| F. Haritacılığın ilerlemesi | Evet: 31 harita çizildi, 11'i kopyalandı; en iyi haritanın değeri 0,55 |

**Yapılmayanlar**
- Şifalı bitkiler ve balık yatakları ayrı ayrı keşfedilebilir kaynak değil. Oyunda yeri belli böyle bir kaynak yok; belge de kaynak uydurulmamasını istiyordu.
- Hiçbir sınır yerleşimi izlediğim dünyalarda kasabaya dönüşmedi.
- Küçük dünyalarda deniz çabuk bittiği için seferler çoğu zaman dünyanın kenarında son bulur.

## Vahşi doğa ve av
- Tavşanlar bir yılda 101'den 252'ye çıkıyordu. Şimdi 17 yıl boyunca 35–66 arasında kalıyor ve denenen iki dünyada hiçbir tür tükenmedi.
- Büyük av artık birlikte yapılıyor: toplanma, rüzgâra karşı yaklaşma, pusu, sürme, kan izi. Sekiz yılda 24 avın 11'i başarılı (%46). Tavşan tuzakla avlanıyor.
- Dosyalar: `wildlife.js`, `chase.js`; belge: `docs/WILDLIFE.md`.

## Bütün fazların derin kontrolü
208 sınama çalıştı, 188'i ilk seferde geçti. Kalanlar tek tek incelendi. Bulunan gerçek hatalar onarıldı:
- **Çökme:** ok atarken görünümü değişen bir kişi her karede hata verip görüntüyü durduruyordu. Artık tek bir nesnenin hatası resmi durduramaz.
- **Geçim:** eski dünyalarda insanlar yorgun, odunsuz ve evsizdi; gece yarısı yetişkinlerin ancak üçte biri uyuyordu.
- **Haritacı** işi bitirmeden baştan başlatılıyor, harita hiç bitmiyordu.
- Birbirini dışlaması gereken iki gelenek birlikte yaşayabiliyordu.
- Kral ve kraliçe geceye saraya yetişemiyor, yağmurda dışarıda kalıyordu.
- Derin suda mahsur kalan kişi orada kalıyordu.
- Dar telefonda beş almanak sayfası taşıyordu.

Son sürümle 288'lik yeni bir dünya 111. yıla, 3500 kişilik eski dünya 201'den 215'e kadar yürüdü: hata yok. Yeni dünyada kaydedip açınca her şey aynı kaldı. Rastgele basma sınaması telefonda iki, masaüstünde bir kez geçti.

Kalan sınama notları: bazı sınamalar şansa bağlıdır ve arada bir düşer. Bellek sınaması yeni dünyada 14/14. Çok kalabalık iki eski dünyada düşen maddeler var (birinde 1, ötekinde 2). Nedeni ölçüldü: telefon sürümü resimler için yaklaşık 88 MB'lık sınıra dayanıyor ve o anda ekrandaki yaklaşık 120 resim sayfasından 2 ila 8'ini yarı boyda gösteriyor. Bu, sayfanın kapanmasını önleyen korumadır; Phase 8 sürümünde de aynı ölçüldü, yani yeni bir hata değildir. Ama o dünyalarda yakından bakınca birkaç resim bir süre daha yumuşak görünebilir.

## Hız
| | önce | sonra |
|---|---|---|
| 3600 kişi: en uzun duraklama | 714 ms | 80 ms |
| 1450 kişi: en uzun duraklama | 66 ms | 25 ms |
| 3600 kişi: ortalama adım | 10,6 ms | 10,8 ms |
| 3600 kişi: hızlı geçişte bir yıl | 33,8 sn | 33,3 sn |

Kazanç takılmaların kalkmasında. Ortalama hız ve çizim süresi değişmedi. Resim kalitesine dokunulmadı. Ayrıntılar: `docs/PERFORMANCE.md`.
