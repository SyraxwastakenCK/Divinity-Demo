# Divinity – mimari haritası ve denetim

Özgün oyun (`original/index.v1798037489.html`) el değmeden saklanıyor. Tek dosyalık kod 126 kaynak modüle ayrıldı; `python3 build.py` onları aynı sırayla `dist/index.html` içinde birleştirir. Bugün 147 modül var: 21'i yeni, 27 dosya genişletildi, silinen modül yok.

## Katmanlar
| Katman | Modüller | Görev |
|---|---|---|
| Çekirdek | `core/` | yardımcılar, tohumlu rastgelelik, DV kayıt defteri ve olay kancaları |
| İçerik | `content/` | türler, sprite'lar, binalar, birlikler, tanrısal güçler, olaylar, yasalar |
| Dünya | `world/` | arazi, su, bölgeler, bitki örtüsü |
| Benzetim | `sim/` | çevre, ekosistem, kişiler, yerleşim, ekonomi, inanç, siyaset, savaş, tanrı |
| Çizim | `render/` | izometrik sahne, su, ışık, atmosfer, gökyüzü, varlıklar |
| Arayüz | `ui/` | menü, üst bar, paneller, almanak, mercekler, ses, ayarlar |

Akış: `main.js` → `loop` → `tick` (süre × hız) → `DV.emit('simStep')` → her sistem kendi seyrek adımını atar → `draw`. 1 gün = 40 sn, 1 yıl = 320 sn (1x hızda).

## Yeni sistemler nerede
| Dosya | Ne yapar | Neye bağlı |
|---|---|---|
| `sim/cosmos.js` | değiştirilebilir doğa yasaları, uzun iklim çağları | çevre, ömür, bilgi hızı |
| `sim/geology.js` | maden damarları | madencilik, ekonomi |
| `sim/market.js` | kıtlığa göre fiyat, sikke, borç | ticaret, hazine |
| `sim/explore.js` | keşif kolları, haritalar, sürgün | bilinen dünya, ilk temas |
| `sim/psyche.js` | duygu, bağ, amaç, anı, kavga, hırsızlık | kişi kararları, eş seçimi |
| `sim/diplomacy.js` | elçi, antlaşma, ambargo, toprak talebi | savaş sebepleri |
| `sim/ethnos.js` | kültür doğar, yayılır, erir | evlilik, huzursuzluk |
| `sim/census.js` | yıllık sayım | bütün grafikler |
| `sim/chronicle.js` | olay arşivi, olası sebep ve sonuç | almanak |
| `sim/ages.js` | geç çağ bilgileri, 14 dönem, gerileme | binalar, yönetim |
| `sim/realms.js` | başkaldırı, iç savaş, birlik | siyaset |
| `sim/campaign.js` | yolda erzak, yorgun asker, savaş bıkkınlığı | savaş, hoşnutluk |
| `sim/providence.js` | seçilmişler, ilham, kehanet, efsanevi varlık, yeni tür | tanrı gücü |
| `content/industry_art.js` | fabrika, istasyon, hastane vb. çizimler | yerleşim |
| `render/atmosphere.js` | rüzgâr, sis, parıltı, ay evreleri, alçak güneş | ışık |
| `world/planet.js` | iklim kuşakları, yağmur gölgesi, yeni biyomlar (kuşak 3) | arazi, bitki, hayvan |
| `sim/warcamp.js` | gece konağı ve savaş kampı: kurma, yemek, uyku, nöbet, baskın, abluka, erzak | savaş, ordu, stratejik yerler |
| `sim/strategic.js` | doğal kilit noktalar, karakollar, geçiş parası, gözcü | savaş, ticaret, tarım, balık |
| `sim/bazaar.js` | çöl yapıları ve eşyaları, gölge molası, vaha göçerleri | yerleşim, ticaret |
| `content/civ_camp.js`, `tools/campart.py` | 72 resmin ölçüleri; resimleri kesip `dist/assets_6.js` yapan araç | çizim |
| `ui/menu.js`, `settings.js`, `almanac.js`, `charts.js`, `lenses_world.js`, `audio.js` | menü, ayarlar, 16 sayfalık almanak, grafikler, 9 yeni mercek, ses ve müzik | hepsi |

## Başlangıçtaki eksikler
Menü ve dünya seçenekleri, ses, grafik, uzun iklim, fiyat, diplomasi, kültür, kişisel duygular, orta çağ sonrası dönemler, dönüşümlü otomatik kayıt, bozuk kayıt kurtarma ve otomatik test yoktu.
