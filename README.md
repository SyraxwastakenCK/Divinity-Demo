# Divinity: The First Creation
- Derleme: `python3 tools/lang.py` (Türkçe sözlük → `dist/lang_tr.js`), sonra `python3 build.py` (→ `dist/index.html`). Bu iki dosya depoda durmaz; yeni kopyada önce bunları çalıştır
- Telefon uygulaması: `python3 tools/app.py` → `site/` (bir https adresine konur, Safari'de Paylaş → Ana Ekrana Ekle)
- `dist/assets_*.js`, `dist/sounds_*`, `dist/book/`: oyunun resimleri ve sesleri; bunlar yeniden üretilemez, bu yüzden depoda durur
- Çalıştırma: `python3 -m http.server -d dist 8000` → http://localhost:8000 (`?nomenu=1` menüyü atlar)
- Belgeler: `docs/AUDIT.md` (mimari), `docs/DEVLOG.md` (günlük), `docs/BUGS.md` (hatalar), `docs/SOCIETY.md` (yönetme hakkı, inanç, toprak, yaşlılar), `docs/ANIMATION.md` (hareketler), `docs/DIPLOMACY.md` (halklar arası ilişkiler, Faz 7), `docs/GAPS.md` (başka oyunlarla karşılaştırma)

## Testler (Node ve Playwright gerekir)
| Komut | Ne dener |
|---|---|
| `node tests/ages.js` | bütün bilgiler, çağlar, yönetimler, geç dönem binaları |
| `node tests/divine.js` | tanrı güçleri, efsaneler, yeni türler, kronik |
| `node tests/shelf.js kayit.json a\|b\|c`, `node tests/app.js` | kayıt rafı bozulunca ne olur; telefon uygulaması (önce `tools/app.py`) |
| `node tests/saves.js old` / `new` | eski sürüm kaydı, bozuk veri, dönüşümlü otomatik kayıt |
| `node tests/envoy.js`, `node tests/remnant.js`, `node tests/seeds.js` | elçi yolculuğu ve geçersiz hedef koruması, küçülen halkların birleşmesi, aynı tohum = aynı arazi |
| `node tests/ui.js desktop CIKTI a` / `b`, `node tests/ui.js mobile CIKTI` | menü, paneller, almanak, mercekler |
| `node tests/look.js CIKTI 77 noon:12:40` | görüntü ve ses |
| `node tests/camp.js CIKTI 12 192 1`, `node tests/campsave.js 14` | savaş kampı baştan sona, kayıt/yükleme, açlıkla teslim, gözcü |
| `node tests/places.js CIKTI 6 432 .5`, `node tests/biomes.js CIKTI 6 576` | stratejik yerler, çöl kenti, bütün biyomlar |
| `node tests/life.js 192 9 10 [çağ]` | iç dünya, boş zaman, eserler, entrika, haydut ve esirlerin kendiliğinden işleyişi |
| `node tests/dark.js 505`, `node tests/beasts.js 505` | gece yaratıkları; dev yaratıklar ve tanrının yaratığı |
| `node tests/dragon.js` | ejderhanın hareketleri, ateşi, ölümü ve ateş sırasında kayıt |
| `node tests/spectacle.js [a\|b]` | dev yaratıklar, kara kule, altın yığını (a); yangın, gök olayları ve ilahi işaretler (b) |
| `node tests/cinema.js [a\|b\|c\|d\|e\|f]` | açılış sinematiği: ilk ziyaret ve dokunma (a), kendi kendine akış ve ses (b), atlama, kayıt ve tekrar (c), ekran boyları ve yedek yollar (d), zayıf ya da çöken cihaz (e), telefon belleği (f) |
| `node tests/saga.js [a\|b\|c]` | oyun içi anlatıcı: her replik çağrılıyor mu (a), gerçek olaylarda ve kayıtta (b), ses dosyası ve çalma (c) |
| `node tests/saga_view.js [a\|b\|b1..b4\|c\|d\|e kayit.json]` | yeni replikler gerçek olaylardan geliyor mu (a, c, d), kamera gidiyor, izliyor, dönüyor, oyuncuya yol veriyor mu (b), eski kayıt ve akış (e) |
| `node tests/wyrm.js a/b/c/d` | ejderhanın aklı: açken kimseye dokunmaz, önce uyarır, yalnız öfkelendiği ve gönlü alınmayan halka saldırır |
| `node tests/myth.js a/b/c` | Ak Geyik ve Gece Kurdu: tanrının bildiği gerçek, halkların emin olamadığı söylentiler |
| `node tests/saga_holy.js` | kutsal hayvanların replikleri gerçek olaylardan geliyor mu |
| `node tests/appease.js [a\|b]` | halkların ejderhayı yatıştırma yolları |
| `node tests/firecost.js` | büyük yangının çizim süresi |
| `node tests/happen.js 11`, `node tests/hand.js 14` | olaylar, çağlar, anlatıcı, fermanlar; birini yönetme, yapı rüyası, yeni kayıt alanları |
| `node tests/legends.js 224 3 30 3 cikti.txt` | nadir olayların uzun sürede ne sıklıkla kendiliğinden geldiği |
| `node tests/long.js 192 11 120 10 cikti.txt` | uzun ömürlü dünya |
| `node tests/centuries.js 192 21 200 5 cikti.txt [tür] [kayıt.json]` | 200 yıl: her 5 yılda bütün listelerde imkânsız durum aranır, dünya çizilir, pencereler açılır; her 20 yılda kaydedilip geri yüklenir ve karşılaştırılır |
| `node tests/royals.js a`…`d`, `node tests/shipyards.js a`…`c`, `node tests/bigger.js`, `node tests/bigworld.js 7 864` | kral, kraliçe, muhafız ve saray; tersaneler; yapı boyları; büyük dünyalar |
| `node tests/smoke.js`, `node tests/prof.js 288 4242 5 1` | hızlı bakış, işlemci profili |

Uzun koşuları aynı anda en çok iki tane çalıştırın: her tarayıcı 2 GB'a yakın bellek kullanır.
