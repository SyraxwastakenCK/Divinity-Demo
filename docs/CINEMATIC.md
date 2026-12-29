# Açılış sinematiği: İlk Yaratılış

## Akış
| Sahne | Ne olur | Dokunuş | Kendi kendine |
|---|---|---|---|
| Karanlık | ses yok, sonra tek ışık; dünya arkada kurulur | başlamak için | en az 12,5 sn |
| Kıvılcım | ilk ışık doğar | hızlandırır | 8 sn |
| Evren | yıldızlar, bulutsular, sarmal gökada | hızlandırır | 14 sn |
| Seçim | parlayan kaynak | ışığa dokun | 8 sn |
| I Madde | dönen toz diski, yuvarlanan göktaşları; hepsi toplanıp küre olur | basılı tut | 17 sn |
| II Dünya | göktaşı yağmuru; dokunulan yere dev bir kaya çarpar, dalgası yayılır, kopan parçalar halka olur | gezegene dokun | 14 sn |
| III Sular | halkadan ay doğar; fırtına, yağmur, okyanus | gezegene dokun | 16 sn |
| IV Kara | dağlar ufukta gökyüzüne karşı yükselir, kamera haritaya dalar | denize dokun | 17 sn |
| V Doğa | gerçek harita: dalga geçtikçe toprak ve ağaçlar gelir | karaya dokun | 17 sn |
| VI Yaşam | gerçek hayvanlar uyanır, kamera bir sürüyü izler | karaya dokun | 17 sn |
| VII Dünya senin | gün doğar, "DIVINITY", iniş | gezegene dokun | 40 sn |
| İniş | bulutların içinden oyunun başladığı yere | | 8 sn |

Dokunulmazsa yaklaşık 3 dakika 10 saniye, dokunarak yaklaşık 2 dakika.

## Kurallar
- Yalnız ilk ziyarette kendiliğinden gelir (kayıt yoksa ve `divinity.cinema` işareti yoksa). İşaret bitince ya da atlanınca konur; yarıda kalan ziyaret sayılmaz.
- "New world" sayfasında "Watch its creation" seçeneği; ana menüde "The first creation" ile tekrar. Tekrar, başlıktaki dünyanın üzerinde oynar; hiçbir şey kurulmaz ve kaydedilmez.
- Kayıt yüklemek sinematiği oynatmaz. WebGL2 yoksa dünya sinematiksiz başlar; ses dosyası gelmezse altyazılarla oynar.
- Kare hızı düşerse görüntü çözünürlüğü kendiliğinden azalır (`CineGL.pace`).
- Telefonda (`LEAN`, `src/core/lean.js`) V. perde, VI. perde ve inişte oyunun kendi tuvali doğrudan görünür; ışık, dalga, bulut ve bulut perdesi saydam olarak üstüne çizilir (`CineGL.OVER`). Bilgisayardaki yol (`GAME` + `POST`) aynen durur. Parlama ve ışık huzmeleri telefonda, oyunun görüntüsünün pul boyunda (yaklaşık 110x240) bir kopyasından, üç karede bir yapılır (`glimpse`); renk dengesi CSS süzgeciyle verilir.

- Gezegen (`PLANET`): kabuk, kraterler ve bulutlar bir kez küp dokuya (`BAKE`), kıyılar ve dağlar bir kez haritaya (`FINE`) işlenir; her karede yalnız okunur. Küp boyu cihazın hızına göre 128-1024. Yapılamazsa ilk gezegen (`PLANET0`) çizer. Katı cisimler (`BV`/`BF`): göktaşları, çarpan kaya, ay.
- Çözünürlük: telefon 0,7 ile başlar, 1'e kadar çıkar, 0,42'nin altına inmez. Küçültmek hız kazandırmazsa (ör. pil tasarrufu 30 kare) çözünürlük geri verilir.
- Kötü biten bir ziyaretin izi sürüm taşır (`CINE_V`): eski sürümde çöken bir telefon yeni sürümde hafif biçime düşmez.
- Her perdede anlatıcının ikinci sözü olabilir (`narr2`, dokunuştan `np` saniye sonra); söz uzunsa perde onu bekler (`C.late`).

## Ses varlıkları
- Müzik: `void spark cosmos choice b1-b7 r1-r7` (`tools/cinema/orchestra.py`). Bestesi bu proje için yazıldı; her nota gerçek bir çalgıcının kaydı: Versilian Studios Chamber Orchestra 2 Community Edition (CC0, github.com/sgossner/VSCO-2-CE). Koro ve en derin gümlemeler `score.py`'den gelir; ilk, bütünüyle hesaplanan beste de orada durur.
- Efekt: `x_pulse x_boom x_rise x_rumble x_rain x_wind`.
- Anlatıcı: `n_void n_spark n_cosmos n_a1-n_a7 n_a2b-n_a7b` (`tools/cinema/narrate.py` ve `voice2.py`, Qwen3-TTS 1.7B, Apache-2.0). Ses kimseye ait değildir: yazıyla tarif edildi. İlk anlatıcı `voice.py`'de durur (Kokoro-82M).
- Paket: `python3 tools/cinema/pack.py MUZIK SES dist/assets_10.js`.

İleride gerçek bir ses sanatçısı ya da orkestra kaydı konacaksa aynı adlarla değiştirmek yeterli.
