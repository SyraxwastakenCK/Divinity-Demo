# Başka oyunlarla karşılaştırma: ne eksikti, ne eklendi
Tutan oyunlarda oyuncuyu bağlayan mekanikler çıkarıldı ve Divinity'nin gerçek koduyla karşılaştırıldı.
**Vardı** = bu turdan önce de çalışıyordu. **Eklendi** = bu turda yazıldı; yanında modülü var.

## Tanrı ve dünya kum havuzları (WorldBox, Black & White, Populous)
| Mekanik | Durum | Divinity'de nasıl |
|---|---|---|
| Dünya çağları | Eklendi, `worldages.js` | Umut, Güneş, Gözyaşı, Ay, Harikalar, Kaos, Buz, Kül, Karanlık, Hüzün; iklimi, ruh halini ve karanlık şeyleri hafifçe eğer |
| Kişi özellikleri (trait) | Eklendi, `minds.js` | Doğuştan ve sonradan edinilen izler; anne babadan çocuğa geçer, her birinin gerçek etkisi vardır |
| Ejderha, dev, dev yaratıklar | Eklendi, `titans.js` | Ejderha, taş dev, deniz yılanı, ağaç dev; haraç, avcı seferi, hazine |
| Zombi, vampir, kurt adam, hayalet, büyücü kulesi | Eklendi, `nightkin.js` | Nadirdir; insanlar tanrı olmadan da baş edebilir, bazen masumu suçlar |
| Kasırga, tsunami, asit yağmuru, çöküntü | Eklendi, `tempests.js` | 15 yeni olay; çoğu tanrı gücü olarak da verilebilir |
| Bir kişiyi yönetme | Eklendi, `avatar.js` | "Live as them": yürü, avlan, kur yap, çal, tahta çık |
| Gözde kişiler, ad verme | Eklendi, `avatar.js` | Kişi, halk ve yer; izlenenin başına gelen haber verilir |
| Tarih haritası | Eklendi, `atlas.js` | Sınırlar yıl yıl saklanır, film gibi oynatılır |
| Yeni türlerin doğması | Eklendi, `speciate.js` | Uzun süre ayrı kalan sürü başka bir türe dönüşür |
| Tanrının öğrenen yaratığı | Eklendi, `familiar.js` | Övgü ve azarla öğrenir, büyür; iyiliği ya da kötülüğü tanrıya yazılır |
| Tapınmayla güç, mucizeler, arazi şekillendirme | Vardı | İbadet enerjisi, peygamberler, tapınaklar, arazi araçları |

## Yaşam ve koloni (RimWorld, Dwarf Fortress, The Sims)
| Mekanik | Durum | Divinity'de nasıl |
|---|---|---|
| Ruhsal çöküntü ve ilham | Eklendi, `minds.js` | Küsme, içki, saldırganlık, donakalma; ardından sakinlik. Av, iş, söz, şifa, yapım ilhamları |
| Anlatıcı (olay temposu) | Eklendi, `storyteller.js` | Dünyanın hâline bakar; zor günden sonra insaflı, uzun rahatlıktan sonra acımasız. Kapalı / Sakin / Dengeli / Vahşi |
| Boş zaman ve eğlence | Eklendi, `leisure.js` | Zar, şarkı, top, güreş, kartopu, yüzme, yıldızlar; meyhane, tiyatro, oyun alanı |
| Ustalık nöbeti ve adlı eserler | Eklendi, `relics.js` | Eserin üstünde o halkın başına gerçekten gelen bir olay vardır; miras kalır, çalınır, gömülür, bulunur |
| Şarkılar ve kitaplar | Eklendi, `letters.js` | Gerçek olaylar üzerine; halktan halka gezer, unutulabilir; kütüphane korur |
| Haydut baskını | Eklendi, `outlaws.js` | Sürgün ve kaçaklardan oluşur, saklanma yeri vardır, avlanır, yol keser, depoya girer |
| Esir, fidye, kaçış, isyan | Eklendi, `captives.js` | Yasa ile kaldırılabilir |
| İhtiyaçlar, hastalık, aile, yas, anı, beceri | Vardı | – |

## Hanedan ve entrika (Crusader Kings)
| Mekanik | Durum | Divinity'de nasıl |
|---|---|---|
| Sırlar, gizli ilişkiler | Eklendi, `intrigue.js` | Ortaya çıkarsa sevgi kine döner, çiftler ayrılır |
| Suikast ve taht planları | Eklendi, `intrigue.js` | Yandaş aranır, gece buluşulur, her gün ele verilme olasılığı vardır; mahkeme bazen masumu cezalandırır |
| Evlilik, veraset, yönetim biçimi, iç savaş, vasallık | Vardı | – |

## Kent kurma ve yönetme (Cities: Skylines, Anno, Banished, Tropico, Frostpunk, Songs of Syx)
| Mekanik | Durum | Divinity'de nasıl |
|---|---|---|
| Fermanlar | Eklendi, `edicts.js` | 12 ferman; yöneticiler kendileri çıkarır, tanrı da fısıldayabilir. Her birinin seveni ve küseni vardır |
| Yaşam kalitesi göstergesi | Eklendi, `services.js` | Gıda, ev, sağlık, hava, güvenlik, neşe, inanç, yönetim, sevgi; insanlar iyi olan yere göçer |
| Duman, gece bekçisi, evsizlik, kent bahçesi | Eklendi, `services.js` | Ocak ve fabrikalar havayı kirletir, yağmur temizler |
| Yapıyı elle yerleştirme | Eklendi, `avatar.js` | Rüyada gösterilir; halk kendi odunu ve emeğiyle kurar |
| Üretim zinciri, fiyat, ticaret, yol, sur, konut, okul, sanayi | Vardı | – |

## Bilerek ya da şimdilik eksik olanlar
- **Yaşam benzetimiyle çelişen silahlar:** WorldBox'taki atom bombası ve "gri çamur" gibi haritayı silen araçlar yok; yıkım için göktaşı, yanardağ, sel, kasırga gibi doğal güçler var.
- **Elle kent çizimi:** Yol, bölge ve boru döşeme yok. Kenti halk kurar, tanrı yalnız yön verir. Bu, oyunun temel fikridir.
- **Çok oyunculu oyun ve mod desteği** yok.
- **Uçan ya da kara taşıtları** (araba, tren, uçak) çizilmiyor; geç çağlarda da insanlar yürür, hayvan ve tekne kullanır.
- **Çok büyük dünyada 50x hız** işlemciye bağlıdır; yol arama henüz ayrı iş parçacığında değildir.
