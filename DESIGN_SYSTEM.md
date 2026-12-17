# Beyz Routine&Care — Tasarım Sistemi

| | |
|---|---|
| Sürüm | 1.0 (planlama) |
| Tarih | 17 Aralık 2026 |
| Yön | **Ritim Kadranı** (onaylandı) |
| Uygulama | Tailwind CSS v4 token'ları — `src/design/tokens.css` (Faz 0) |

> Bu dosya görsel ve etkileşim kararlarının tek kaynağıdır. Bileşenlerde ham hex, sabit px font boyutu veya rastgele
> süre kullanılmaz; her şey buradaki token'lardan gelir.

---

## 1. Tasarım yönü

**Fikir:** Gün bir daire, beden bir ritim. Uygulamanın tek cesur öğesi Bugün ekranındaki **Ritim Kadranı**dır:
uyku, ilaç, rutin, kafein, su ve döngüyü tek bakışta 24 saatlik bir kadranda gösterir. Geri kalan her şey sessiz,
native ve disiplinlidir: Apple'ın sistem yazı tipleri, iOS tarzı gruplanmış listeler, alt paneller.

**İlkeler**

1. **Cesaret tek yerde.** Kadran dışında dekoratif gradyan, doku veya süs yok.
2. **Pastel yüzeydir, mürekkep bilgidir.** Pasteller zemin, dolgu ve izdir; metin, ikon ve anlam taşıyan çizgiler
   ölçülmüş koyu tonlardadır.
3. **Native önce.** iOS'un yazı tipleri, büyük başlıkları, alt panelleri ve kaydırma davranışları taklit değil,
   doğrudan kullanılır (`-apple-system`, `ui-rounded`, `ui-serif`).
4. **Hareket bir şeyi açıklar.** Kullanıcı eylemine yanıt veren hareket serbesttir; kendiliğinden hareket yalnızca
   günün ilk açılışında kadranın çizilmesidir.
5. **Rakamlar kahramandır.** Ölçüm uygulamasında sayılar yuvarlak, sakin ve büyük; etiketler küçük ve ikincil.

**Ayrışma notu:** Kadran Apple Watch aktivite halkalarına benzememelidir: üç renkli iç içe kapanan halkalar, neon renkler
ve "halkayı kapat" metaforu kullanılmaz. Kadran bir saat kadranıdır: 24 saat işaretleri, yaylar ve işaretçiler.

## 2. Renk

### 2.1 Temel token'lar

| Token | Açık | Koyu | Rol |
|---|---|---|---|
| `bg` | `#F7F6FB` | `#14121B` | Uygulama zemini (lila tonlu kırık beyaz / gece moru) |
| `surface` | `#FFFFFF` | `#1E1B27` | Liste grupları, widget'lar, alt paneller |
| `surface-2` | `#EFEDF6` | `#2A2635` | İkincil yüzey, giriş alanları, seçili satır |
| `ink` | `#2C2838` | `#F2F0F7` | Birincil metin ve ikon |
| `ink-2` | `#5E596E` | `#BDB8CC` | İkincil metin |
| `ink-3` | `#716C82` | `#9A94AC` | Üçüncül metin, eksen etiketleri, pasif ikon |
| `hairline` | `#DEDBE8` | `#3A3547` | Ayırıcı çizgiler, kenarlıklar |
| `danger` | `#B3261E` | `#F2B8B5` | Silme, geri alınamaz eylemler |
| `warning` | `#8A5A00` | `#F3C97A` | Dikkat notları (sağlık uyarısı değil) |
| `scrim` | `rgba(20,18,27,.32)` | `rgba(0,0,0,.48)` | Alt panel arka perdesi |
| `on-accent` | `#FFFFFF` | `#14121B` | Dolu vurgu zeminindeki metin/ikon (birincil düğme, Hızlı Ekle, kaydırma eylemi). Koyu temada vurgu tonları açık olduğundan koyu metin |

### 2.2 Renk aileleri

Her aile üç tondan oluşur: **fill** (yüzey/iz), **mid** (grafik serisi, ≥3:1), **ink** (metin, ikon, ilerleme yayı, ≥4,5:1).

| Aile | fill (açık / koyu) | mid (açık / koyu) | ink (açık / koyu) |
|---|---|---|---|
| Lavanta (`lavender`) | `#D9D1F3` / `#3B3360` | `#7B68C8` / `#9C8BE6` | `#5B4BA0` / `#C9BEF5` |
| Adaçayı (`sage`) | `#CFE0CC` / `#2C4535` | `#5A8A66` / `#7FB08B` | `#36613F` / `#AFD3B4` |
| Gökyüzü (`sky`) | `#CFE4F4` / `#24405A` | `#3E7DB3` / `#6FA6D6` | `#2A6391` / `#A9CFEE` |
| Gül kurusu (`rose`) | `#EECDD0` / `#4F2E37` | `#B5566B` / `#D9879A` | `#8C3B4F` / `#F0B9C2` |
| Kum (`sand`) — kırık beyazın koyu tonu | `#EFE4D2` / `#3D3326` | `#9C7535` / `#D2AE72` | `#6B4E1F` / `#EBD3A8` |

**Marka birincil rengi:** `lavender-ink` (`#5B4BA0` / `#C9BEF5`). Birincil düğmeler, bağlantılar, etkin sekme.

### 2.3 Modül → aile eşlemesi

| Aile | Modüller | Gerekçe |
|---|---|---|
| Gökyüzü | Su, Egzersiz | Su, hareket, nefes |
| Lavanta | Uyku, Ruh hali ve enerji, Günlük, Odak | Zihin ve dinlenme |
| Adaçayı | Alışkanlık, Rutin, İlaç ve vitamin, Hedef | Bakım ve süreklilik |
| Gül kurusu | Döngü, Kilo ve ölçüler | Beden |
| Kum | Kafein, Beslenme | Yiyecek ve içecek |
| Nötr (`ink`) | Görevler, Planlayıcı, Takvim | Planlama; renk dikkat dağıtmasın |

### 2.4 Kullanım kuralları

1. **Metin ve ikon** yalnızca `ink`, `ink-2`, `ink-3` veya bir ailenin `ink` tonuyla yazılır. Pastel `fill` üzerinde metin
   her zaman `ink` veya aynı ailenin `ink` tonudur.
2. **İlerleme yayı** (halka, kadran yayı) pastel iz üzerinde **aile `ink` tonu**yla çizilir (≥4,8:1). `mid` ton pastel
   iz üzerinde yetersiz kalabilir (adaçayı 2,89:1).
3. **Grafik serileri** `surface`/`bg` üzerinde **`mid`** tonlarla çizilir (≥3,7:1). İkinci ve sonraki seriler ayrıca
   farklı işaret şekli veya çizgi deseni kullanır.
4. **Renk tek başına bilgi taşımaz:** durumlar ikon, desen veya metinle de ayrışır.
5. `danger` yalnızca geri alınamaz eylemlerde; gecikmiş görev, eksik su gibi durumlarda **kullanılmaz** (suçlamayan ton).

### 2.5 Ölçülmüş kontrast (WCAG 2.x)

| Çift | Açık | Koyu | Eşik |
|---|---|---|---|
| `ink` / `bg` | 13,31 | 16,41 | 4,5 |
| `ink-2` / `surface` | 6,71 | 8,77 | 4,5 |
| `ink-3` / `surface` | 5,04 | 5,81 | 4,5 |
| `lavender-ink` / `surface` | 7,10 | 9,80 | 4,5 |
| `lavender-ink` / `lavender-fill` | 4,85 | 6,65 | 4,5 |
| `sage-ink` / `sage-fill` | 5,17 | 6,37 | 4,5 |
| `sky-ink` / `sky-fill` | 4,88 | 6,57 | 4,5 |
| `rose-ink` / `rose-fill` | 5,00 | 6,99 | 4,5 |
| `sand-ink` / `sand-fill` | 6,11 | 8,48 | 4,5 |
| `ink` / herhangi bir `fill` | ≥9,73 | ≥9,25 | 4,5 |
| `mid` tonlar / `bg` (grafik) | ≥3,71 | ≥5,84 | 3,0 |
| Beyaz / regl dolgusu `#A84860` | 5,58 | — | 4,5 |
| `#1E1B27` / koyu regl dolgusu `#D9879A` | — | 6,35 | 4,5 |
| `on-accent` / `lavender-ink` (birincil düğme) | 7,10 | 10,75 | 4,5 |
| `on-accent` / `danger` · `on-accent` / `sage-ink` | 6,54 · 7,15 | 10,86 · 11,31 | 4,5 |
| `bg` / `ink` (bildirim metni) · `lavender-fill` / `ink` (bildirim eylemi) | 13,31 · 9,79 | 16,41 · 10,16 | 4,5 |
| `ink-2` / `surface-2` (giriş alanı ipucu metni) | 5,79 | 7,63 | 4,5 |

> `ink-3` / `surface-2` açık temada **4,34** — eşiğin altında; `surface-2` üzerinde ikincil metin `ink-2` olur.
> Tüm çiftler `npm run check:contrast` ile `tokens.css`'ten okunup doğrulanır (84 denetim, Faz 0).

> Yeni bir renk çifti eklenirken aynı ölçüm yapılır ve bu tabloya yazılır (Faz 0'da `npm run check:contrast` betiği).

### 2.6 Döngü renk dili

| Durum | Görünüm (açık) | Görünüm (koyu) | Ekran okuyucu |
|---|---|---|---|
| Regl — kayıtlı | Dolu `#A84860`, beyaz rakam | Dolu `#D9879A`, koyu rakam | "Regl, kayıtlı" |
| Lekelenme — kayıtlı | Rakam altında küçük `rose-ink` nokta | Aynı | "Lekelenme, kayıtlı" |
| Regl — tahmini (en olası günler) | `rose-fill` + 1,5 px **kesikli** `rose-ink` kenar | Koyu eşdeğer | "Tahmini regl" |
| Tahmin aralığı (belirsiz uzantı) | Dolgu yok, `rose-ink` %25 **çapraz çizgi deseni** | Aynı | "Tahmini regl aralığı, belirsiz" |
| Doğurganlık penceresi — tahmini | `sky-fill` + **noktalı** `sky-ink` kenar | Koyu eşdeğer | "Tahmini doğurganlık penceresi" |
| Ovülasyon — tahmini | Rakam altında küçük `sky-ink` eşkenar dörtgen | Aynı | "Tahmini ovülasyon" |
| Gecikme | Kesikli `ink-3` kenar | Aynı | "Regl beklenen aralığı geçti" |
| Bugün | 2 px `ink` halka | Aynı | "Bugün" |

Gerçek ve tahmin **her zaman** dolu/kesikli farkıyla ayrışır; yalnızca renk tonu farkı kullanılmaz. Gösterge (legend)
takvimin altında her zaman erişilebilir.

### 2.7 Sıralı ölçek (ısı haritaları)

Ruh hali (1–5) lavanta ölçeği: `#EDE9F9` → `#D9D1F3` → `#B3A6E6` → `#7B68C8` → `#5B4BA0`.
Alışkanlık tutarlılığı adaçayı ölçeği aynı yapıda üretilir. Kayıt olmayan gün: `surface-2` + ince çapraz çizgi.
Hücreye dokununca değer metinle gösterilir. Koyu tema ölçekleri Faz 6'da aynı yöntemle ölçülerek eklenir.

## 3. Tipografi

### 3.1 Yazı tipi aileleri

| Token | Yığın | Apple cihazında | Diğer platformlarda |
|---|---|---|---|
| `font-sans` | `-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, sans-serif` | SF Pro | Sistem yazı tipi |
| `font-rounded` | `ui-rounded, "Nunito Variable", -apple-system, system-ui, sans-serif` | SF Pro Rounded | Nunito (gömülü) |
| `font-serif` | `ui-serif, "Literata Variable", Georgia, serif` | New York | Literata (gömülü) |

- **SF Pro**: tüm arayüz metni. **SF Pro Rounded**: ölçüm rakamları, kadran merkezi, widget değerleri, zamanlayıcı.
  **New York**: yalnızca Günlük modülü başlıkları ve haftalık yansıma metni.
- Yedek yazı tipleri (`@fontsource-variable/nunito`, `@fontsource-variable/literata`) **latin + latin-ext** alt
  kümeleriyle (Türkçe ğ, ş, ı, İ için) uygulamaya gömülür; çalışma anında dış sunucudan yüklenmez.
  Tarayıcı bunları yalnızca sistem yazı tipi yoksa indirir.
- Değişen sayılarda `font-variant-numeric: tabular-nums` (zamanlayıcı, toplamlar); diğer yerlerde orantılı rakam.

### 3.2 Ölçek (iOS varsayılan metin boyutu "Büyük" referans)

| Token | Boyut / satır | Ağırlık | Kullanım |
|---|---|---|---|
| `text-large-title` | 34 / 41 | 700 | Sekme başlıkları ("Bugün") |
| `text-title-1` | 28 / 34 | 700 | Modül ekranı başlığı |
| `text-title-2` | 22 / 28 | 700 | Bölüm başlıkları |
| `text-title-3` | 20 / 25 | 600 | Alt panel başlıkları |
| `text-headline` | 17 / 22 | 600 | Liste satırı başlığı (vurgulu) |
| `text-body` | 17 / 22 | 400 | Gövde metni, giriş alanları |
| `text-callout` | 16 / 21 | 400 | Açıklamalar |
| `text-subhead` | 15 / 20 | 400 | Widget başlıkları, ikincil satırlar |
| `text-footnote` | 13 / 18 | 400 | Notlar, zaman etiketleri |
| `text-caption` | 12 / 16 | 400 | Grafik eksenleri, rozetler |
| `text-tab` | 11 / 13 | 500 | Sekme çubuğu etiketi |
| `num-display-xl` | 56 / 60 | 600, rounded | Kadran merkezi tek büyük değer |
| `num-display-l` | 40 / 44 | 600, rounded | Modül ekranı özet değeri |
| `num-display-m` | 28 / 32 | 600, rounded | Widget değeri |

- **Dinamik metin boyutu:** iOS metin boyutu ayarı, `font: -apple-system-body` uygulanmış gizli bir ölçüm öğesinden okunur;
  oran `--type-scale` değişkenine yazılır ve tüm metin token'ları bu oranla ölçeklenir (0,88–1,6 aralığında sınırlanır).
  Boşluk token'ları ölçeklenmez. Davranış Faz 0'da gerçek iPhone'da doğrulanır.
- Giriş alanlarında yazı boyutu **en az 16 px** (iOS otomatik yakınlaştırmasını önler).
- Satır uzunluğu en fazla ~70 karakter (günlük metni serif olduğunda satır yüksekliği 1,55).
- Tümü büyük harfli etiket, başlıklarda tek kelimeyi renk/italikle vurgulama, başlık üstü küçük "eyebrow" etiketleri
  **kullanılmaz**.

## 4. Boşluk, ızgara ve yerleşim

### 4.1 Boşluk ölçeği (4 pt temelli)

`space-0.5` 2 · `space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-5` 20 · `space-6` 24 · `space-8` 32 ·
`space-10` 40 · `space-14` 56

| Kural | Değer |
|---|---|
| Ekran yan boşluğu | 16 |
| Liste grubu iç boşluğu | 16 yatay, 12 dikey |
| Bölümler arası | 32 |
| Widget ızgara aralığı | 12 |
| Minimum dokunma alanı | 44 × 44 |

### 4.2 Bugün ekranı ızgarası (393 pt genişlikte)

- İki sütun; sütun genişliği `(393 − 2×16 − 12) / 2 ≈ 174,5`.
- Widget boyutları: **S** 1×1 (≈174×174), **M** 2×1 (361×174), **L** 2×2 (361×360).
- Kadran: çap `min(312, ekran genişliği − 64)`.

### 4.3 Güvenli alanlar ve iOS ekranı

- `viewport-fit=cover`; üst/alt boşluklar `env(safe-area-inset-*)` ile.
- Sekme çubuğu yüksekliği 49 + alt güvenli alan; büyük başlık alanı 52 + üst güvenli alan.
- Yükseklik hesaplarında `100vh` yerine `100dvh` / `100svh`.
- Kaydırma kapsayıcılarında `overscroll-behavior: contain`; yalnızca ana içerik kaydırılır, kabuk sabittir.

### 4.4 Büyük ekranlar (Android tablet / masaüstü)

| Genişlik | Düzen |
|---|---|
| < 600 | Mobil düzen |
| 600–899 | İçerik en fazla 600 px ortada; sekme çubuğu altta |
| ≥ 900 | Sol kenar navigasyonu; içerik 640 px sütun; alt paneller ortalanmış iletişim kutusu olur |

## 5. Şekil ve derinlik

| Token | Değer | Kullanım |
|---|---|---|
| `radius-xs` | 8 | Çip, küçük rozet |
| `radius-sm` | 12 | Düğme, giriş alanı |
| `radius-md` | 16 | Liste grubu |
| `radius-lg` | 22 | Widget kartı |
| `radius-xl` | 28 | Alt panel üst köşeleri |
| `radius-full` | 9999 | Hap düğmeler, halkalar |

- **Hiyerarşi kuralı:** iç içe öğelerde `dış yarıçap = iç yarıçap + iç boşluk`. Her öğeye aynı yarıçap verilmez.
- **Gölge yalnızca yüzen öğelerde:** alt panel `0 -8px 32px rgba(44,40,56,.12)`; Hızlı Ekle düğmesi
  `0 6px 16px rgba(91,75,160,.28)`. Kartlar ve liste grupları gölgesizdir; zemin–yüzey farkı ve gerekirse `hairline`
  ile ayrışır. Koyu temada gölge yok, yüzey basamakları var.
- **Malzeme (blur):** yalnızca sekme çubuğu ve kaydırınca küçülen başlık:
  `backdrop-filter: blur(20px) saturate(180%)`, zemin %72 opak `bg`. Başka yerde blur kullanılmaz (performans).

## 6. İmza öğesi: Ritim Kadranı

### 6.1 Geometri

- SVG, çap `D`; 24 saat = 360°, saat başına 15°. **00:00 üstte**, saat yönünde.
- Katmanlar dıştan içe:

| Yarıçap | Katman | Modül | Görünüm |
|---|---|---|---|
| 0,48 D | **Döngü bandı** | M09 | 4 px bant. Saat değil, **döngü ilerlemesi**: üstten başlayıp döngü günü / tahmini uzunluk oranında dolar (`rose-ink`). Doğurganlık penceresi noktalı `sky-ink` segment, tahmini regl bölgesi kesikli `rose-ink`. |
| 0,44 D | **Saat işaretleri** | — | 24 kısa çizgi (`ink-3`, hairline); 00, 06, 12, 18 etiketli (`text-caption`). |
| 0,38 D | **Uyku izi** | M08 | 14 px iz. Planlanan uyku penceresi `lavender-fill`; dün geceki gerçek uyku `lavender-ink` yay; uyanıklıklar yayda boşluk; gündüz uykuları aynı izde kısa yaylar. |
| 0,31 D | **Olay işaretleri** | M12, M05, M04, M13 | İlaç: adaçayı daire (dolu = alındı, içi boş = sırada, çarpı = atlandı). Rutin: adaçayı yuvarlak kare. Saatli görev: `ink` küçük kare. Kafein: kum üçgen. Görsel boyut ≥ 8 px. |
| 0,22 D–0,46 D | **Şimdi ibresi** | — | 2 px `ink` çizgi, yuvarlak uçlu, dış ucunda 4 px nokta. Dakikada bir güncellenir, animasyonsuz. |
| 0–0,20 D | **Merkez: su kabı** | M07 | Daire içinde `sky-fill` → `sky-mid` su seviyesi = hedef yüzdesi (görselde en fazla %100, aşınca "+" rozeti). Ortada `num-display-m` "1,2 L", altında `text-footnote` "/ 2,1 L". |

- **Günün geçen kısmı:** saat işareti yarıçapında, gün başlangıcından (04:00) şimdiye kadar 14 px `lavender-fill` iz;
  geçen saatlerin işaretleri `ink-2`, kalanlar `hairline`. Kapanan halka değil, açık bir yaydır (Faz 0 kararı).
- Merkez (su modülü gelene kadar): saat `num-display-m` + selamlama (`text-footnote`); kadranın altında
  "Gün bitimine X sa Y dk".
- Kapalı modülün katmanı çizilmez; boşluk yeniden dağıtılmaz (kadran tutarlı kalır).
- Su modülü kapalıysa merkezde tarih ve sıradaki tek öğe yazar. Tüm modüller kapalıysa kadran yerine sade tarih başlığı.

### 6.2 Etkileşim

| Hareket | Sonuç |
|---|---|
| Merkeze dokun | Varsayılan bardak eklenir; su seviyesi yay (spring) ile yükselir; "Geri al" bildirimi |
| Merkeze uzun bas | Miktar alt paneli (bardaklar, özel miktar) |
| Uyku yayına dokun | Uyku ayrıntısı |
| İşaretçiye dokun | Öğe paneli: ilaç için *Alındı / Atla / Ertele*, rutin için *Başlat* |
| Kadranın boş bölgesine dokun | Günün zaman çizelgesi alt paneli |

Üst üste binen işaretçiler kümelenir (sayı rozeti); dokununca liste açılır. İşaretçi dokunma alanı 32 px, kadranın altındaki
liste her öğenin erişilebilir eşdeğeridir.

### 6.3 Hareket

- **Günün ilk açılışı (tek orkestre an):** döngü bandı çizilir → uyku yayı çizilir → işaretçiler belirir → su yükselir;
  toplam ≤ 900 ms. Gün içindeki sonraki açılışlarda giriş animasyonu yoktur.
- Su ekleme: seviye yayla yükselir (`spring-water`), yüzeyde tek bir küçük dalga.
- Azaltılmış hareket açıksa: tüm katmanlar anında çizilir, su seviyesi 150 ms opaklık geçişiyle güncellenir, dalga yok.

### 6.4 Erişilebilirlik

- Kadran `role="img"` ve özet etiketi taşır: *"Ritim kadranı. Uyku 23:40–07:10, 7 saat 30 dakika. Su 1,2 / 2,1 litre.
  Sıradaki: 20:00 D vitamini. Döngünün 12. günü."*
- Altında "Ayrıntılar" düğmesi ve tam liste vardır; kadran içindeki işaretçiler tek tek odaklanmaz.
- Döngü bandı ve uyku yayı renk yanında desenle de ayrışır (kesikli/noktalı/dolu).

### 6.5 Performans

En fazla ~150 SVG düğümü; katmanlar ayrı bileşenlerde ve verileri değişmedikçe yeniden çizilmez; dakikalık güncelleme
yalnızca ibreyi etkiler.

## 7. Bileşenler

| Bileşen | Özellikler |
|---|---|
| **Uygulama kabuğu** | Büyük başlık (34 pt) kaydırınca 17 pt satır içi başlığa küçülür; sağda eylemler. Sekme çubuğu: 5 öğe, etkin sekme `lavender-ink` + dolu ikon, pasif `ink-3`; etiket 11 pt. |
| **Hızlı Ekle düğmesi** | 56 px daire, `lavender-ink` zemin, beyaz artı, sekme çubuğundan 8 px yükseltilmiş; basınca 0,96 ölçek. |
| **Alt panel** | Konumlar: içerik kadar / orta (%50) / büyük (%92). Tutamak 36×5. Aşağı sürükleyerek veya hızla kapatma. Klavye açıkken `visualViewport` ile yukarı taşınır. Odak panel içinde tutulur, arka plan `inert`. En fazla 2 panel üst üste. |
| **Liste grubu / satır** | iOS gruplanmış liste. Satır min 44 (iki satırlıda 52). Önde 28 px yuvarlak kare içinde aile `fill` zemin + `ink` ikon. Sağda değer / ok / anahtar. |
| **Kaydırma eylemleri** | Sağa: tamamla/alındı (`sage-ink` zemin, beyaz metin). Sola: ertele (`surface-2`), sil (`danger`). Eylem genişliği 72; %60'tan fazla kaydırma birincil eylemi tetikler. Uzun bas menüsü erişilebilir eşdeğerdir. |
| **İlerleme halkası** | Boyutlar 32 / 56 / 96 / 160; kalınlık 3 / 6 / 10 / 14; iz `fill`, yay aile `ink`, yuvarlak uç; ortada rounded rakam. Tamamlanınca bir kez yumuşak nabız. |
| **Widget kartı** | S / M / L; `radius-lg`; `surface`; başlık satırı (ikon + `text-subhead` `ink-2`); dokununca modül. Düzenleme modunda sürükleme tutamacı ve kaldır düğmesi (sallanma animasyonu yok). |
| **Düğmeler** | Birincil: `lavender-ink` zemin, beyaz metin. İkincil: `surface-2`, `ink`. Metin düğmesi: `lavender-ink`. Yıkıcı: `danger`. Yükseklik 50 (tam genişlik) / 44 / 32 (çip; dokunma alanı 44'e genişletilir). Basınca 0,97 ölçek. Metne ok (→) eklenmez. |
| **Adımlayıcı ve hızlı miktarlar** | −/+ adımlayıcı; "+150", "+250", "+500" çipleri; özel bardaklar. |
| **Bölümlü seçici** | Gün / Hafta / Ay / Yıl; iOS tarzı kayan seçim göstergesi. |
| **Anahtar (toggle)** | Safari 17.4+ `<input type="checkbox" switch>` (native görünüm); diğer tarayıcılarda aynı görünümlü özel anahtar. Açık rengi `sage-ink`. |
| **Ölçek seçici (1–5)** | Ruh hali, enerji, açlık/tokluk, kalite: 5 büyük düğme, Lucide ikon + metin etiketi; seçili olan aile `fill` + `ink` kenar. |
| **Çip / etiket** | Seçilince onay ikonu da çıkar (yalnızca renk değil). |
| **Sayı girişi** | `inputmode="decimal"`; virgül ve nokta kabul; birim soneki; ≥16 px. |
| **Tarih / saat** | Native `type="date"` / `type="time"` (iOS çarkları); hazır seçenekler: "Şimdi", "15 dk önce", "Dün". |
| **Bildirim (toast)** | Sekme çubuğunun üstünde; 4 sn; tek seferde bir tane; "Geri al" eylemi; `aria-live="polite"`. |
| **Üst bant (hatırlatma)** | Uygulama açıkken üstte; dokununca ilgili eylem; yukarı kaydırarak kapatma. |
| **Boş durum** | Aile `fill` daire içinde 40 px Lucide ikon + tek cümle + birincil eylem. |
| **İskelet** | Yalnızca 150 ms'den uzun süren yüklemelerde (modül parçası, analiz hesabı); yuvarlak bloklar, 1,2 sn yavaş opaklık nabzı; azaltılmış harekette sabit. |
| **Grafik kabı** | Başlık + dönem seçici; yalnızca yatay en fazla 3 kılavuz çizgisi (`hairline`); eksen `ink-3` 12 pt; seriler `mid`; dokununca değer kartı; "Tablo olarak göster" seçeneği. |
| **Takvim hücresi** | Min 44×44; bugün `ink` halka; seçili `ink` dolu; en fazla 3 modül noktası + "+"; döngü katmanı §2.6. |
| **Yıllık ısı haritası** | 31 sütun × 12 satır; hücre 9 px, aralık 2 px (361 pt'ye sığar); §2.7 ölçeği. |
| **Zaman çizelgesi öğesi** | Saat (`text-footnote`, tabular, `ink-3`) + modül ikon çipi + metin + değer; dikey `hairline` bağlantı. |
| **Check-in akışı** | Büyük alt panel; adım noktaları (gerçek bir sıra olduğu için); her adımda "Atla". |
| **Kurulum rehberi** | Tarayıcıda açılınca tam ekran; Safari paylaş ikonu (Lucide `share`) ile 3 adım. |
| **Onay sayfası** | Yıkıcı eylemler için iOS eylem sayfası tarzı; tüm verileri silmede `SİL` yazma kutusu. |

## 8. Hareket

| Token | Değer | Kullanım |
|---|---|---|
| `duration-fast` | 120 ms | Basma geri bildirimi, sekme değişimi (çapraz geçiş) |
| `duration-base` | 200 ms | Anahtar, çip, küçük durum değişimi |
| `duration-medium` | 320 ms | Sayfa geçişi |
| `duration-slow` | 500 ms | Grafik ilk çizimi |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Genel |
| `ease-decelerate` | `cubic-bezier(0, 0, 0, 1)` | Giriş |
| `ease-accelerate` | `cubic-bezier(0.3, 0, 1, 1)` | Çıkış |
| `spring-sheet` | stiffness 380, damping 36 | Alt panel |
| `spring-press` | stiffness 600, damping 30 | Düğme basma |
| `spring-water` | stiffness 120, damping 18 | Su seviyesi |

- **Sayfa geçişi:** iOS tarzı yatay itme (yeni sayfa sağdan, önceki %30 paralaks). Sekmeler arası yalnızca çapraz geçiş.
- **Kutlama:** hedef tamamlanınca halkada tek yumuşak nabız + bildirim. Konfeti yok.
- **Azaltılmış hareket:** tüm konum/ölçek animasyonları 150 ms opaklık geçişine dönüşür; kadran çizimi ve dalga yok.
- Her bölümün kaydırınca "yukarı kayarak belirme" animasyonu ve her kartta hover geçişi **kullanılmaz**.

## 9. Etkileşim ve jestler

- **Kaydırma eylemleri** yalnızca liste satırlarında; ana içerikte yatay kaydırmalı karusel yok (sistem geri jestiyle çakışır).
- **Uzun basma:** bağlam menüsü (düzenle, kopyala, sil) ve widget düzenleme moduna giriş.
- **Sürükle-bırak:** dokunmada 250 ms bekleme + 5 px tolerans (kaydırmayla çakışmaz); sürüklenen öğe 1,03 ölçek ve gölge;
  bırakılan yer önizlenir. Klavye ile sıralama da desteklenir.
- **Dokunsal geri bildirim:** iOS web'de titreşim API'si yok; native anahtar dışında geri bildirim görsel ve harekettir.
- **Geri dönüş:** standalone modda tarayıcı geri düğmesi olmadığından her alt sayfada sol üstte geri düğmesi bulunur.

## 10. Durumlar

| Durum | Davranış |
|---|---|
| Boş | Ne yapılacağını söyleyen tek cümle + eylem. Örn. "Henüz su kaydın yok. İlk bardağını eklemek için dokun." |
| Yetersiz veri (analiz) | İlerleme: "Bu ilişki için 9/14 gün veri var." Tahmin veya sonuç gösterilmez. |
| Yükleniyor | Yerel veriler anında; yalnızca >150 ms işlerde iskelet. |
| Hata | Ne olduğu + nasıl düzeltileceği; özür ve belirsizlik yok. Modül hata sınırı: "Bu bölüm açılamadı. Uygulamayı yeniden başlat; sorun sürerse yedeğini al." |
| Yeni sürüm | Alt bildirim: "Yeni sürüm hazır." + "Yenile". |
| Yedek eski | Profil'de ve haftada en fazla bir kez Bugün'de: "Son yedek 9 gün önce." + "Şimdi yedekle". |

## 11. İkonografi

- **Lucide React**, çizgi kalınlığı 1,75; boyutlar 16 / 20 / 24 / 28. İkonlar metin rengini (`currentColor`) alır.
- Etkin sekme ikonu: Lucide'de dolu varyant olmadığından aynı ikon `currentColor` ile %18 opak dolgu + 2 çizgi kalınlığı.
- Emoji ikon olarak **kullanılmaz**.
- Ruh hali ölçeği: Lucide yüz ikonları (`face-angry`, `face-slightly-frowning`, `face-neutral`, `face-slightly-smiling`,
  `face-grinning`) + metin etiketi. (lucide-react 1.94'te eski `angry/frown/meh/smile/laugh` adları kaldırıldı.)
- Modül ikonları: su `glass-water`, uyku `moon`, döngü `flower-2`, ruh hali `face-slightly-smiling`, kafein `coffee`, egzersiz `activity`,
  beslenme `utensils`, ilaç `pill`, kilo `scale`, alışkanlık `repeat`, rutin `list-checks`, görev `circle-check`,
  planlayıcı `calendar-clock`, günlük `notebook-pen`, hedef `target`, odak `timer`. Adlar lucide-react 1.94'te doğrulandı
  (Faz 0); eşleme `src/design/moduleIcons.ts`. Uyarı ikonu: `triangle-exclamation-point`, çöp: `trash`.

## 12. Erişilebilirlik kontrol listesi

- [ ] Metin kontrastı ≥4,5:1, büyük metin ve anlamlı grafik öğeleri ≥3:1 (§2.5 tablosu)
- [ ] Dokunma alanları ≥44×44
- [ ] Tüm ikon düğmelerinde erişilebilir ad
- [ ] Odak görünür (`lavender-ink` 2 px halka, 2 px boşluk)
- [ ] Alt panellerde odak tuzağı ve kapatınca odağın geri dönmesi
- [ ] Azaltılmış hareket ve iOS metin boyutu
- [ ] Renk tek bilgi taşıyıcısı değil (döngü, ısı haritası, grafik serileri)
- [ ] Grafiklerin tablo alternatifi
- [ ] `lang="tr"`; sayılar ve tarihler Türkçe biçimde okunur
- [ ] Faz 7'de `web-design-guidelines` skill'i ile tam denetim

## 13. Metin yazımı

| Kural | Doğru | Yanlış |
|---|---|---|
| Etken, net fiil | "Kaydet", "Su ekle" | "Gönder", "İşlemi tamamla" |
| Eylem ile sonuç aynı kelime | Düğme "Sil" → bildirim "Silindi" | Düğme "Sil" → "İşlem başarılı" |
| Suçlamayan | "Yeniden başlamak için iyi bir gün" | "Seriyi kaybettin!" |
| Belirsizlik açık | "Tahmini aralık: 3–7 Ocak" | "Reglin 5 Ocak'ta başlayacak" |
| İlişki dili | "Geç kafein aldığın gecelerde uykun daha kısa" | "Kafein uykunu bozuyor" |
| Cümle düzeni büyük harf | "Haftalık yansıma" | "HAFTALIK YANSIMA", "Haftalık Yansıma" |

**Sözlük:** Kayıt, Hedef, Alışkanlık, Rutin, Görev, Hatırlatma, Öneri, Yedek, Geri yükle, Zor gün, Döngü, Regl,
Doğurganlık penceresi (tahmini), Eğilim.

**Biçimler:** `17 Aralık Çarşamba`, `14:30`, `7 sa 30 dk`, `1.250 ml`, `1,2 L`, `62,4 kg`, `%85`.

## 14. Kaçınılacaklar

- Apple aktivite halkalarına benzeyen üçlü renkli kapanan halkalar
- Sıcak krem zemin + yüksek kontrastlı serif + kiremit vurgu kombinasyonu
- Dekoratif gradyan yıkamaları, dokular, rastgele blur
- Aynı yarıçap ve aynı gölgeli birbirinin aynı kart ızgarası
- Tümü büyük harf etiketler, başlık üstü küçük etiketler, ortası noktalı meta dizileri, düğme metnine ok
- Her bölümde kendiliğinden giriş animasyonu
- Emoji ikonlar, kırmızı "başarısız" vurguları, utandırıcı dil

## 15. Tailwind v4 eşlemesi

- Token'lar `src/design/tokens.css` içinde CSS değişkeni olarak tanımlanır; `@theme inline` ile Tailwind yardımcı
  sınıflarına bağlanır (`bg-surface`, `text-ink-2`, `bg-sage-fill`, `text-sky-ink`, `rounded-lg`…).
- Tema: `<html data-theme="light|dark">`. "Sistem" seçiliyse küçük bir başlangıç betiği (`public/theme-init.js`,
  CSP uyumlu harici dosya) ilk çizimden önce `prefers-color-scheme`'e göre özniteliği ayarlar ve değişiklikleri dinler.
- `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));` — çoğu bileşen anlamsal token kullandığı için
  `dark:` öneki nadiren gerekir.
- Bileşen sınıflarında ham hex, `px` font boyutu veya keyfi süre (`duration-[437ms]`) kullanılmaz; lint kuralıyla
  denetlenir (`scripts/check-structure.mjs`, Faz 0).
- Tailwind'in varsayılan renk paleti kaldırılmıştır (`--color-*: initial`); yalnızca bu dosyadaki renkler sınıf üretir.
- Süreler `duration-fast|base|medium|slow` yardımcılarıyla; JS animasyonları `src/design/motion.ts` token'larını kullanır.
- Güvenli alan: `pt-safe`, `pb-safe`; malzeme: `material`; sayılar: `tabular`.
