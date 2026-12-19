# Beyz Routine&Care — Tasarım Sistemi

| | |
|---|---|
| Sürüm | 2.1 |
| Tarih | 19 Aralık 2026 |
| Yön | **Gün Çiçeği** — cıvıl cıvıl yeniden tasarım (kullanıcı kararı, 18 Ara). 1.0'ın "sessiz, native, lavanta" yönü bırakıldı. **2.1 (19 Ara):** yalnızca açık tema, daha yoğun pembe zemin, daha fazla renk |
| Uygulama | Tailwind CSS v4 token'ları — `src/design/tokens.css` |

> Bu dosya görsel ve etkileşim kararlarının tek kaynağıdır. Bileşenlerde ham hex, sabit px font boyutu veya rastgele
> süre kullanılmaz; her şey buradaki token'lardan gelir.

---

## 1. Tasarım yönü

**Kullanıcı kararı (18 Ara):** "Tasarım banal, basmakalıp ve yapay zekâyla yapıldığı belli. Kadınlara yönelik bir uygulama;
cıvıl cıvıl ve güzel olsun." 1.0'ın gri-lila zemin + beyaz iOS listeleri + soluk lavanta yönü bu yüzden bırakıldı.

**Fikir:** Gün bir çiçek. Her saat bir taç yaprağıdır; yaşanan saatler o saatin gökyüzü rengiyle açar — gece leylak,
şafak pembe, sabah kayısı ve ayçiçeği, öğle nane ve gök mavisi, gün batımı yine pembe. Bugün ekranındaki **Gün Çiçeği**
(Ritim Kadranı'nın görünümü) uygulamanın imzasıdır. Renkler bir bahar bahçesidir: ahududu vurgu, leylak, nane, gök,
kayısı, ayçiçeği; zemin şeker pembesi, metin mürdüm (koyu erik). Başlıklar yumuşak, dolgun bir serifle
(Fraunces, yumuşak eksen) yazılır — 70'lerin güneşli çiçek afişleri; gövde metni iOS'un sistem yazısıdır.

**Kullanıcı kararı (19 Ara, 2.1):** "Koyu modu kaldır. Arka plan açık temadaki pembenin biraz daha yoğun hali olsun.
Cıvıl cıvıl bir tasarım istiyorum." → Uygulamanın **tek teması** açık temadır (tema ayarı ve Görünüm ekranı kaldırıldı).
Zemin allık beyazından **şeker pembesine** (`#FFE2EC`) koyulaştı; beyaz kartlar bu zeminde öne çıkar. Pastel `fill`
tonları biraz doygunlaştı. Her sekmenin büyük başlığının yanında o sekmenin renklerinde üç çiçekten oluşan bir
**başlık bahçesi** açar; Profil ana ekranı beyaz liste yerine renk bloklu kutucuklarla kurulur; widget ikonları beyaz
çiçek rozetlerde durur. Ayrıntılar §2, §7.

**İlkeler**

1. **Cıvıl cıvıl ama düzenli.** Renk bilgi taşır: her modülün kendi rengi vardır ve kartlar o renkle boyanır. Zemin
   pembe, kartlar beyaz veya renkli; düzen ızgaralı. Renk karmaşa değil, kimlik ve yön.
2. **Tek motif: çiçek.** Yuvarlak taç yapraklı biçim şu yerlerde görünür: Gün Çiçeği, Hızlı Ekle düğmesi, profil
   avatarı, takvimde seçili gün, boş durum rozeti, sekme başlığı bahçesi, kart/kutucuk ikon rozetleri ve tamamlanan
   alışkanlık / rutin (2.1). Kalp, yıldız, kelebek gibi başka süs, doku veya dekoratif gradyan yok.
3. **Pastel yüzeydir, mürekkep bilgidir.** Pastel (`fill`) zemin ve izdir; metin, ikon ve anlam taşıyan çizgiler ölçülmüş
   koyu tonlardadır (`ink`). Parlak tonlar (`pop`) yalnızca büyük dekoratif şekillerdir (taç yaprakları, rozetler).
4. **Native iskelet.** Gövde metni iOS sistem yazısı ve Dinamik Metin; alt paneller, güvenli alanlar, iOS 26'daki gibi
   yüzen kapsül sekme çubuğu.
5. **Hareket bir şeyi açıklar.** Kendiliğinden hareket tek: günün ilk açılışında çiçeğin açması (başlık bahçesi
   durağandır). Dokunuşa verilen
   tepkiler hafif yaylıdır (küçük bir sekme); kaydırınca belirme, sürekli titreşen öğe yok.
6. **Rakamlar kahramandır.** Büyük değerler başlık yazısıyla, veri ve tablolardaki rakamlar SF Pro Rounded ile.

**Ayrışma notu:** Kadran Apple Watch aktivite halkalarına benzememelidir: üç renkli iç içe kapanan halkalar, neon renkler
ve "halkayı kapat" metaforu kullanılmaz. Gün Çiçeği bir saat kadranıdır: 24 yaprak = 24 saat, 00/06/12/18 etiketleri ve
şimdi işareti.

## 2. Renk

### 2.1 Temel token'lar

Uygulamanın tek teması vardır (2.1: koyu tema kaldırıldı). iOS koyu moddayken de uygulama açık görünür; native
denetimler `color-scheme: light` ile açık kalır.

| Token | Değer | Rol |
|---|---|---|
| `bg` | `#FFE2EC` | Uygulama zemini: şeker pembesi (2.0'daki `#FFF6F8` allık beyazının yoğun hali) |
| `surface` | `#FFFFFF` | Liste grupları, kartlar, alt paneller |
| `surface-2` | `#FBE8EF` | İkincil yüzey (beyaz üstünde): giriş alanı, bölümlü seçici izi, nötr ikon zemini |
| `ink` | `#2E1432` | Birincil metin ve ikon (mürdüm) |
| `ink-2` | `#67475F` | İkincil metin |
| `ink-3` | `#7A5B74` | Üçüncül metin, eksen etiketleri, pasif ikon (pembe zeminde 4,5'i korumak için koyulaştı) |
| `hairline` | `#F3D9E3` | Ayırıcı çizgiler, kenarlıklar |
| `accent` | `#BE1456` | **Marka: ahududu.** Birincil düğme, Hızlı Ekle, etkin sekme, bağlantı, odak halkası, bugün |
| `accent-fill` | `#FFD3E3` | Vurgu yüzeyi: etkin sekme hapı, takvim gezinme düğmeleri (pembe zeminden ayrışsın diye koyulaştı) |
| `on-accent` | `#FFFFFF` | `accent`, `danger` ve `sage-ink` dolgusu üstündeki metin ve ikon |
| `on-pop` | `#2E1432` | `pop` dolgusu üstündeki metin ve ikon |
| `danger` | `#C0262D` | Yalnızca geri alınamaz eylemler |
| `warning` | `#8A5A00` | Dikkat notları (sağlık uyarısı değil) |
| `scrim` | `rgb(46 20 50 / .32)` | Alt panel arka perdesi |

### 2.2 Renk aileleri

Her aile dört tondan oluşur: **fill** (pastel yüzey/iz), **mid** (grafik serisi, ≥3:1), **ink** (metin, ikon, ilerleme
yayı, ≥4,5:1) ve **pop** (parlak dekoratif şekil: taç yaprağı, rozet, başlık bahçesi).

| Aile (token — ad) | fill | mid | ink | pop |
|---|---|---|---|---|
| `lavender` — Leylak | `#E5D5FF` | `#8559E8` | `#5A28B8` | `#A98BFF` |
| `sage` — Nane | `#BFEFD4` | `#138F5F` | `#0A6644` | `#4FD89F` |
| `sky` — Gök | `#C3E4FF` | `#1A84D6` | `#0B5A9E` | `#5CB9FF` |
| `rose` — Gül | `#FFC8DC` | `#DB3A78` | `#A8164F` | `#FF73A8` |
| `sand` — Kayısı | `#FFD9B8` | `#C9640A` | `#8F4300` | `#FFA052` |
| `sun` — Ayçiçeği | `#FFEA94` | `#9E7800` | `#6E5200` | `#FFCE3A` |

> 2.1 değişiklikleri: `fill` tonları biraz doygunlaştı (gül, pembe zeminden ayrışsın diye belirgin biçimde);
> `sage-mid` ve `sun-mid` pembe zeminde grafik eşiğini (3:1) korumak için hafifçe koyulaştı (ton aynı).

> Token adları (`lavender`, `sage`, `sand`…) veritabanında saklanan `ColorFamily` değerleridir; göç gerektirmemek için
> korunur. Arayüzde ve dokümanda Türkçe adlar geçer. `sun` 2.0'da eklendi (birleşim tipine yeni değer; göç gerekmez).

### 2.3 Modül → aile eşlemesi

| Aile | Modüller | Gerekçe |
|---|---|---|
| Gök | Su, Egzersiz | Su, hareket, nefes |
| Leylak | Uyku, Günlük ve notlar, Odak | Gece, zihin, dinlenme |
| Ayçiçeği | Ruh hali ve enerji, Hedefler | Neşe, enerji, umut |
| Nane | Alışkanlıklar, Rutinler, İlaç ve vitamin | Bakım ve süreklilik |
| Gül | Döngü, Kilo ve ölçüler | Beden |
| Kayısı | Kafein, Beslenme | Yiyecek ve içecek |
| Nötr (`ink`) | Görevler, Planlayıcı, Takvim | Planlama; renk dikkat dağıtmasın |

### 2.4 Kullanım kuralları

1. **Metin ve ikon** yalnızca `ink`, `ink-2`, `ink-3`, `accent` veya bir ailenin `ink` tonuyla yazılır. Pastel `fill`
   üzerinde metin `ink`, `ink-2` veya aynı ailenin `ink` tonudur; `pop` üzerinde yalnızca `on-pop`.
2. **İlerleme yayı** pastel iz üzerinde **aile `ink` tonu**yla çizilir (≥5,5:1).
3. **Grafik serileri** `surface`/`bg` üzerinde **`mid`** tonlarla çizilir (≥3,26:1). Birden çok seri aynı grafikte olduğunda
   renk sırası sabittir: **gök → nane → leylak → kayısı → gül → ayçiçeği** (seriler sıralamaya göre yeniden boyanmaz;
   her seri kendi modülünün rengini taşır). Bu sıra dataviz `validate_palette.js` ile ölçüldü (komşu renk körlüğü
   ΔE ≥ 10,3); 2.1'de `sage-mid` ve `sun-mid` aynı tonda hafifçe koyulaştı (sıra ve ayrışma korunur).
   İkinci ve sonraki seriler yine de farklı işaret şekli veya çizgi deseniyle de ayrışır. `pop` tonları veri serisi olmaz.
4. **`pop`** yalnızca büyük dekoratif şekillerde: Gün Çiçeği yaprakları, şimdi işareti, tamamlanan adım rozeti,
   sekme başlığı bahçesi (2.1).
5. **Renk tek başına bilgi taşımaz:** durumlar ikon, desen veya metinle de ayrışır.
6. `danger` yalnızca geri alınamaz eylemlerde; gecikmiş görev, eksik su gibi durumlarda **kullanılmaz** (suçlamayan ton).
7. **Ahududu her yere dökülmez:** ekran başına bir birincil eylem, etkin sekme, Hızlı Ekle ve bugün işareti. Ekranın
   rengi modül ailelerinden gelir; bütün arayüzü pembeye boğmak yasak.

### 2.5 Ölçülmüş kontrast (WCAG 2.x)

| Çift | Oran | Eşik |
|---|---|---|
| `ink` / `bg` · `ink` / `surface` | 13,74 · 16,64 | 4,5 |
| `ink-2` / `surface` · `ink-2` / `bg` · `ink-2` / `surface-2` | 7,94 · 6,56 · 6,77 | 4,5 |
| `ink-3` / `surface` · `ink-3` / `bg` | 5,87 · 4,85 | 4,5 |
| `accent` / `surface` · `accent` / `bg` · `accent` / `accent-fill` | 6,13 · 5,06 · 4,58 | 4,5 |
| `on-accent` / `accent` (birincil düğme, Hızlı Ekle) | 6,13 | 4,5 |
| `on-accent` / `danger` · `on-accent` / `sage-ink` | 5,90 · 7,01 | 4,5 |
| aile `ink` / aynı aile `fill` | ≥5,03 | 4,5 |
| aile `ink` / `surface` · aile `ink` / `bg` | ≥7,01 · ≥5,79 | 4,5 |
| `ink` / herhangi bir `fill` · `ink-2` / herhangi bir `fill` | ≥11,52 · ≥5,50 | 4,5 |
| `on-pop` / herhangi bir `pop` | ≥6,20 | 4,5 |
| `mid` tonlar / `bg` · `surface` (grafik) | ≥3,26 · ≥3,95 | 3,0 |
| `on-period` / `period` | 6,33 | 4,5 |
| `bg` / `ink` (bildirim metni) · `accent-fill` / `ink` (bildirim eylemi) | 13,74 · 12,42 | 4,5 |
| `surface` / `sky-ink` (suyun altındaki yazı) · `surface` / `ink` (sayı rozeti) | 7,07 · 16,64 | 4,5 |

> Tüm çiftler `npm run check:contrast` ile `tokens.css`'ten okunup doğrulanır. Yeni bir renk çifti eklenirken aynı
> ölçüm yapılır ve bu tabloya yazılır.

### 2.6 Döngü renk dili

| Durum | Görünüm | Ekran okuyucu |
|---|---|---|
| Regl — kayıtlı | Dolu `#B3245A` (`period`), beyaz rakam | "Regl, kayıtlı" |
| Lekelenme — kayıtlı | Rakam altında küçük `rose-ink` nokta | "Lekelenme, kayıtlı" |
| Regl — tahmini (en olası günler) | `rose-fill` + 1,5 px **kesikli** `rose-ink` kenar | "Tahmini regl" |
| Tahmin aralığı (belirsiz uzantı) | Dolgu yok, `rose-ink` %25 **çapraz çizgi deseni** | "Tahmini regl aralığı, belirsiz" |
| Doğurganlık penceresi — tahmini | `sky-fill` + **noktalı** `sky-ink` kenar | "Tahmini doğurganlık penceresi" |
| Ovülasyon — tahmini | Rakam altında küçük `sky-ink` eşkenar dörtgen | "Tahmini ovülasyon" |
| Gecikme | Kesikli `ink-3` kenar | "Regl beklenen aralığı geçti" |
| Bugün | 2 px `accent` halka | "Bugün" |

Gerçek ve tahmin **her zaman** dolu/kesikli farkıyla ayrışır; yalnızca renk tonu farkı kullanılmaz. Gösterge (legend)
takvimin altında her zaman erişilebilir.

Uygulama (Faz 3): `design/components/MarkedDay` (44 px; göstergede 24 px), hem döngü takviminde hem Takvim sekmesinin
ay görünümünde (Döngü katmanı) kullanılır; kenarlar 1,5 px, çapraz desen `color-mix` ile `rose-ink` %25. Hormonal yöntemde
doğurganlık penceresi ve ovülasyon göstergeden de çıkar. Yıllık harita (12 × 31) küçük daireler: kayıtlı regl `period`,
tahmini regl `rose-pop`, belirsiz aralık `rose-fill`, doğurganlık penceresi `sky-pop`, kayıt yok `surface-2`.

### 2.7 Sıralı ölçek (ısı haritaları)

Ruh hali (1–5) ayçiçeği, alışkanlık tutarlılığı nane ölçeğiyle çizilir: beş basamak aile `fill` → `mid` → `ink`
arasında üretilir ve Faz 6'da ölçülerek buraya yazılır. Kayıt olmayan gün: `surface-2` + ince çapraz
çizgi. Hücreye dokununca değer metinle gösterilir.

## 3. Tipografi

### 3.1 Yazı tipi aileleri

| Token | Yığın | Apple cihazında | Diğer platformlarda |
|---|---|---|---|
| `font-display` | `"Fraunces Variable", ui-serif, Georgia, serif` + `font-variation-settings: "SOFT" 100, "WONK" 1` | Fraunces (gömülü) | Fraunces (gömülü) |
| `font-sans` | `-apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", Roboto, sans-serif` | SF Pro | Sistem yazı tipi |
| `font-rounded` | `ui-rounded, "Nunito Variable", -apple-system, system-ui, sans-serif` | SF Pro Rounded | Nunito (gömülü) |
| `font-serif` | `ui-serif, "Literata Variable", Georgia, serif` | New York | Literata (gömülü) |

- **Fraunces** (Undercase Type, OFL): yumuşak eksen (`SOFT` 100) dolgun, şekerleme gibi yuvarlak uçlar verir; `WONK` 1
  n, m, h harflerine hafif bir neşe katar; optik boyut (`opsz`) yazı boyutuna göre kendiliğinden ayarlanır. Yalnızca
  **20 pt ve üstü başlıklarda ve büyük rakamlarda**: sekme başlıkları, bölüm başlıkları, alt panel başlıkları, Gün
  Çiçeği'nin merkezi, profil adı, ay adı. Gövde, etiket, düğme ve liste satırında **kullanılmaz**.
- **SF Pro**: tüm arayüz metni. **SF Pro Rounded**: veri rakamları (widget değeri, takvim günleri, zamanlayıcı, tablolar).
  **New York**: yalnızca Günlük modülünün gövde metni.
- Gömülü yazı tipleri `@fontsource-variable/*` paketlerinden **latin + latin-ext** alt kümeleriyle (Türkçe ğ, ş, ı, İ)
  uygulamaya paketlenir ve service worker önbelleğine girer; çalışma anında dış sunucudan yüklenmez. Fraunces tüm
  eksenleri taşıyan `full` dosyalarıyla (~105 + 121 KB) gelir ve her platformda indirilir; Nunito ve Literata yalnızca
  sistem yazı tipi yoksa indirilir.
- Değişen sayılarda `font-variant-numeric: tabular-nums` (zamanlayıcı, toplamlar); diğer yerlerde orantılı rakam.

### 3.2 Ölçek (iOS varsayılan metin boyutu "Büyük" referans)

| Token | Boyut / satır | Ağırlık | Yazı tipi | Kullanım |
|---|---|---|---|---|
| `text-large-title` | 36 / 42 | 700 | display | Sekme başlıkları ("Günaydın", "Takvim") |
| `text-title-1` | 28 / 34 | 700 | display | Modül ekranı başlığı, kurulum başlığı |
| `text-title-2` | 22 / 28 | 650 | display | Alt panel başlıkları, ay adı, profil adı |
| `text-title-3` | 20 / 26 | 600 | display | Bölüm başlıkları ("Başlarken", "Modüllerin") |
| `text-headline` | 17 / 22 | 600 | sans | Liste satırı başlığı (vurgulu), kart adı |
| `text-body` | 17 / 22 | 400 | sans | Gövde metni, giriş alanları |
| `text-callout` | 16 / 21 | 400 | sans | Açıklamalar |
| `text-subhead` | 15 / 20 | 400 | sans | İkincil satırlar, çipler |
| `text-footnote` | 13 / 18 | 400 | sans | Notlar, zaman etiketleri |
| `text-caption` | 12 / 16 | 400 | sans | Grafik eksenleri, rozetler |
| `text-tab` | 11 / 13 | 600 | sans | Sekme çubuğu etiketi |
| `num-display-xl` | 56 / 60 | 600 | display | Tek büyük değer |
| `num-display-l` | 40 / 44 | 600 | display | Modül ekranı özet değeri |
| `num-display-m` | 28 / 32 | 600 | rounded | Widget değeri |

- Yazı tipi token'ı ölçek token'ından ayrıdır: başlıklar `font-display` sınıfıyla birlikte kullanılır.
- **Dinamik metin boyutu:** iOS metin boyutu ayarı, `font: -apple-system-body` uygulanmış gizli bir ölçüm öğesinden okunur;
  oran `--type-scale` değişkenine yazılır ve tüm metin token'ları bu oranla ölçeklenir (0,88–1,6 aralığında sınırlanır).
  Boşluk token'ları ölçeklenmez. İstisna: Gün Çiçeği'nin merkezindeki saat ve not kadranla birlikte ölçeklenir
  (`cqw`, §6.1), çünkü kadranın içine sığmak zorundadır; aynı bilgi kadranın erişilebilir etiketinde de vardır.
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
- Gün Çiçeği: genişlik `min(312, ekran genişliği − 48)`, ortalı.

### 4.3 Güvenli alanlar ve iOS ekranı

- `viewport-fit=cover`; üst/alt boşluklar `env(safe-area-inset-*)` ile.
- **Sekme çubuğu yüzen bir kapsüldür** (iOS 26 gibi): yükseklik 64, yanlardan 12, alttan `max(12, alt güvenli alan)`.
  İçerik altında kapsül + boşluk + 24 pay bırakılır (`pb-tabbar`); bildirimler kapsülün 12 üstünde durur.
- Büyük başlık alanı 44 + üst güvenli alan, ardından büyük başlık.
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
| `radius-xs` | 10 | Liste satırı ikon çipi, küçük rozet |
| `radius-sm` | 14 | Giriş alanı, küçük not kutusu |
| `radius-md` | 22 | Liste grubu, bilgi kartı |
| `radius-lg` | 28 | Modül kartı, renk bloklu öne çıkan kart, takvim kartı |
| `radius-xl` | 34 | Alt panel üst köşeleri |
| `radius-full` | 9999 | **Tüm düğmeler** (hap), çipler, bölümlü seçici, sekme kapsülü |

- **Hiyerarşi kuralı:** iç içe öğelerde `dış yarıçap = iç yarıçap + iç boşluk`. Her öğeye aynı yarıçap verilmez.
- **Çiçek biçimi** (`Bloom`): sinüs kenarlı 8 yapraklı daire, yaprak arası derinlik %20 (`design/shapes.ts`). Yalnızca §1'deki yerlerde.
- **Gölge yalnızca yüzen öğelerde**, mürdüm tonlu: sekme kapsülü `0 10px 30px rgb(46 20 50 / .14)`, alt panel
  `0 -10px 40px rgb(46 20 50 / .16)`, Hızlı Ekle `drop-shadow(0 6px 10px rgb(190 20 86 / .32))` (çiçek biçimini izler), bölümlü seçici göstergesi
  `0 1px 3px rgb(46 20 50 / .14)`. Kartlar ve liste grupları gölgesizdir; renk bloğu ve zemin–yüzey farkıyla ayrışır.
- **Malzeme (blur):** yalnızca sekme kapsülü (`material-bar`: %80 opak `surface`) ve kaydırınca küçülen başlık
  (`material`: %80 opak `bg`): `backdrop-filter: blur(20px) saturate(180%)`. Başka yerde blur kullanılmaz (performans).

## 6. İmza öğesi: Gün Çiçeği (Ritim Kadranı)

### 6.1 Geometri

- SVG; geometri `D = 312` birimlik kare üzerinde, görünüm kutusu her yandan 8 birim payla (`-8 -8 328 328`).
  24 saat = 360°, saat başına 15°. **00:00 üstte**, saat yönünde. Saat `h`'nin yaprağı `h:00–h:59` aralığıdır ve
  merkez açısı `(h + 0,5) × 15°`'dir; böylece 00/06/12/18 etiketleri yaprak aralarına düşer.
- Katmanlar dıştan içe:

| Yarıçap | Katman | Modül | Görünüm |
|---|---|---|---|
| 0,465 D | **Saat etiketleri ve şimdi işareti** | — | 00, 06, 12, 18 (`text-caption`, `ink-3`). Şimdi işareti tam dakika açısında 11 birim yarıçaplı rozet: 06:00–18:59 `sun-pop` + güneş, diğer saatlerde `lavender-pop` + ay (ikon `on-pop`). İşarete 12°'den yakın etiket gizlenir. |
| 0,44 D | **Döngü bandı** | M09 (Faz 3) | 3 birimlik bant, iz `rose-fill`. Saat değil, **döngü ilerlemesi**: üstten başlayıp döngü günü / tahmini uzunluk oranında dolar (`rose-ink`, yuvarlak uç). Doğurganlık penceresi noktalı `sky-ink`, tahmini regl aralığı kesikli `rose-ink`; beklenen aralık geçince tüm bant kesikli `ink-3` (gecikme). Hormonal yöntemde pencere çizilmez. Erişilebilir özete "Döngünün 11. günü, …" cümlesi eklenir. |
| 0,215–0,40 D | **Taç yaprakları** | — | 24 yaprak. Taban yarı genişliği 2,5, en geniş yarı genişlik 11,5, yuvarlak uç. Renk: saatin gökyüzü rengi (aşağıda). Gün başlangıcından (04:00) bu yana geçen saatler tam renk; içinde bulunulan saatin yaprağı tam renk ve 7 birim uzun; kalan saatler aynı renkte `--petal-rest-opacity` (%34). |
| yaprak üstünde | **Uyku** | M08 (Faz 1) | Dün geceki gerçek uykuya denk gelen yapraklar **kapanır**: boyları %60'a iner ve `lavender-ink` ile dolar; uyanıklıklar açık yaprak kalır. Planlanan uyku penceresi gelecek yapraklarda kesikli `lavender-ink` kenar. |
| 0,37 D | **Olay işaretleri** | M12, M05, M04, M13 | Tam saat açısında, yaprağın üstünde `surface` zeminli işaretler: ilaç nane kenarlı daire (dolu = alındı, içi boş = sırada, çarpı = atlandı), rutin nane yuvarlak kare, saatli görev `ink` küçük kare, kafein kayısı üçgen. Görsel boyut ≥ 8 birim. |
| 0–0,19 D | **Merkez: papatya göbeği** | — / M07 | `sun-fill` daire. Su modülü yokken: saat (`font-display`, 11,5 cqw) + "X sa Y dk kaldı" (4,2 cqw, `ink-2`). Su açıkken (Faz 1) merkez su kabına dönüşür: boş kısım `sky-fill`, su `sky-ink` (seviye bir ilerleme göstergesidir, bu yüzden `ink` tonu) = hedef yüzdesi (en fazla %100, aşınca `sky-ink` zeminde `surface` "+" rozeti); ortada "1,2 L" ve "/ 2,1 L" (`font-display` 8,6 cqw + 4,1 cqw). Yazının suyun altında kalan kısmı `surface` rengine döner (iki katman, su seviyesiyle aynı geçişle kırpılır), böylece her seviyede kontrast ≥ 4,5 kalır (`ink`/`ink-2` ↔ `sky-fill`, `surface` ↔ `sky-ink`; `sky-mid` üzerinde hiçbir metin rengi 4,5'e ulaşmıyordu). Dokun: bardak ekle; basılı tut: miktar paneli. |

- **Saatin gökyüzü rengi:** çapalar 00 leylak · 04 leylak · 06 gül · 09 kayısı · 11 ayçiçeği · 13 nane · 15 gök ·
  18 gül · 21 leylak (`pop` tonları). Aradaki saatler iki çapa arasında `color-mix(in oklch, …)` ile karışır
  (yaprak rengi `h + 0,5` anına göre). Hesap saf fonksiyondur: `design/dial/petals.ts` + test.
- Merkez metni kadranın genişliğiyle ölçeklenir (`container-type: inline-size`, `cqw`); Dinamik Metin bu iki satırı
  büyütmez, çünkü taşar. Aynı bilgi erişilebilir etikette ve sayfanın başlığında vardır.
- Kapalı modülün katmanı çizilmez; boşluk yeniden dağıtılmaz (çiçek tutarlı kalır).
- Tüm modüller kapalıysa da çiçek görünür (saat ve günün geçen kısmı modülsüz bilgidir).

### 6.2 Etkileşim

| Hareket | Sonuç |
|---|---|
| Merkeze dokun | Varsayılan bardak eklenir; su seviyesi yay (spring) ile yükselir; "Geri al" bildirimi |
| Merkeze uzun bas | Miktar alt paneli (bardaklar, özel miktar) |
| Kapanmış (uyku) yapraklara dokun | Uyku ayrıntısı |
| İşaretçiye dokun | Öğe paneli: ilaç için *Alındı / Atla / Ertele*, rutin için *Başlat* |
| Çiçeğin boş bölgesine dokun | Günün zaman çizelgesi alt paneli |

Üst üste binen işaretçiler kümelenir (sayı rozeti); dokununca liste açılır. İşaretçi dokunma alanı 32 px, çiçeğin altındaki
liste her öğenin erişilebilir eşdeğeridir.

### 6.3 Hareket

- **Günün ilk açılışı (tek orkestre an):** yapraklar gün başlangıcından (04:00) başlayarak saat sırasıyla tabanlarından
  açar: her yaprak `duration-medium` (320 ms), `ease-spring`, yapraklar arası `stagger-petal` (18 ms); toplam ≈ 730 ms.
  Faz 1'de ardından su yükselir; toplam ≤ 900 ms. Gün içindeki sonraki açılışlarda giriş animasyonu yoktur (son açılış
  günü `localStorage`'da `beyz:bloomDay`; yalnızca arayüz kolaylığı, okunamazsa çiçek yine açar).
- Şimdi işareti dakikada bir yer değiştirir, animasyonsuz.
- Su ekleme: seviye yayla yükselir (`spring-water`), yüzeyde tek bir küçük dalga.
- Azaltılmış hareket açıksa: tüm katmanlar anında çizilir, su seviyesi 150 ms opaklık geçişiyle güncellenir, dalga yok.

### 6.4 Erişilebilirlik

- Çiçek `role="img"` ve özet etiketi taşır: *"Gün çiçeği. Saat 09:41, günün yüzde 23'ü geride kaldı. Uyku 23:40–07:10,
  7 saat 30 dakika. Su 1,2 / 2,1 litre. Sıradaki: 20:00 D vitamini. Döngünün 12. günü."*
- Altında "Ayrıntılar" düğmesi ve tam liste vardır; çiçek içindeki işaretçiler tek tek odaklanmaz.
- Döngü bandı ve uyku yaprakları renk yanında biçim ve desenle de ayrışır (kapanmış yaprak, kesikli/noktalı/dolu).

### 6.5 Performans

En fazla ~120 SVG düğümü; yapraklar yalnızca saat değişince yeniden hesaplanır (`memo`), dakikalık güncelleme yalnızca
şimdi işaretini ve merkezi etkiler. Yaprak renkleri CSS `color-mix` ile tarayıcıda karışır; JS'te renk hesabı yok.

## 7. Bileşenler

| Bileşen | Özellikler |
|---|---|
| **Uygulama kabuğu** | Büyük başlık (`font-display` 36) kaydırınca 17 pt `font-display` satır içi başlığa küçülür; sağda eylemler. Bugün'de büyük başlık selamlamadır ("Günaydın" / "Günaydın, Beyz"), satır içi başlık "Bugün". |
| **Başlık bahçesi** (2.1) | Sekme kök sayfalarında büyük başlığın sağında üç çiçek (`Bloom`): büyük (72), orta (44), küçük (28); `pop` tonları, ortalarında `surface` göbek; ekranın sağ kenarından hafifçe taşar, başlıkla birlikte kayar, dokunulmaz ve ekran okuyucudan gizlidir (`aria-hidden`). Her sekmenin kendi üçlüsü: Bugün ayçiçeği–gül–leylak, Takvim gök–ayçiçeği–gül, Analiz leylak–nane–gök, Profil gül–kayısı–nane. Başlık metni çiçeklerle çakışmaz (başlık sütununun sağında 112 pt pay). Hareket yok. |
| **Sekme çubuğu** | Yüzen kapsül (§4.3): `material-bar` + `shadow-bar` + `hairline` kenar, `radius-full`. 4 sekme + ortada Hızlı Ekle. Etkin sekme: `accent-fill` hap içinde `accent` ikon (2,25 çizgi, %18 dolgu) + 11 pt etiket; pasif `ink-3`. |
| **Hızlı Ekle düğmesi** | 56 px **çiçek** (`Bloom`), `accent` dolgu, `on-accent` artı, `drop-fab` gölgesi; kapsülün içinde. Basınca 0,92 ölçek + 45° dönüş (`ease-spring`, `duration-base`); azaltılmış harekette yalnızca opaklık. |
| **Alt panel** | Konumlar: içerik kadar / orta (%50) / büyük (%92). Üst köşe `radius-xl`; başlık `font-display` `text-title-2`. Tutamak 36×5. Aşağı sürükleyerek veya hızla kapatma. Klavye açıkken `visualViewport` ile yukarı taşınır. Odak panel içinde tutulur, arka plan `inert`. En fazla 2 panel üst üste. |
| **Bölüm başlığı** | `SectionTitle`: `font-display` `text-title-3` `ink`, içerikle 8 pt aralık. Başlık üstü etiket yok. |
| **Liste grubu / satır** | `surface`, `radius-md`. Satır min 44 (iki satırlıda 52). Önde 32 px `radius-xs` çip: aile `fill` zemin + aile `ink` ikon (20 px). Satır ayırıcısı metin sütunundan başlar. Sağda değer / ok / anahtar. |
| **Kaydırma eylemleri** | Sağa: tamamla/alındı (`sage-ink` zemin, `on-accent` metin). Sola: ertele (`surface-2`), sil (`danger`). Eylem genişliği 72; %60'tan fazla kaydırma birincil eylemi tetikler. Uzun bas menüsü erişilebilir eşdeğerdir. |
| **İlerleme halkası** | Boyutlar 32 / 56 / 96 / 160; kalınlık 3 / 6 / 10 / 14; iz `fill`, yay aile `ink`, yuvarlak uç; ortada rounded rakam. Tamamlanınca bir kez yumuşak nabız. |
| **Modül kartı / widget** | Renk bloklu: zemin aile `fill`, `radius-lg`, gölgesiz. Üstte 36 px `surface` **çiçek rozeti** (2.1; önce daireydi) içinde aile `ink` ikon; altta ad (`text-headline` `ink`) ve durum (`text-footnote` `ink-2`). S / M / L; dokununca modül. Düzenleme modunda sürükleme tutamacı ve kaldır düğmesi (sallanma animasyonu yok). |
| **Profil kutucukları** (2.1) | Profil ana ekranı beyaz liste yerine iki sütunlu renk bloklu kutucuklardır: aile `fill` zemin, `radius-lg`, 40 px `surface` çiçek rozeti + aile `ink` ikon, ad (`text-headline` `ink`), durum (`text-footnote` `ink-2`). Veri ve yedekleme kutucuğu tam genişliktir (son yedek bilgisi önemli). Alt sayfalar (Modüller, Hatırlatmalar, Veri…) liste grubu olarak kalır. |
| **Öne çıkan kart** | Bugün'deki tek renk bloklu kart (ör. "Başlarken" `sun-fill`): `radius-lg`, içinde bölüm başlığı + ilerleme hapı ("1/3") + satırlar; ayırıcı `ink` %10. Adım numarası 32 px `surface` daire, `font-display`; tamamlanan adım `sage-pop` daire + onay (`on-pop`). |
| **Düğmeler** | Hepsi hap (`radius-full`). Birincil: `accent` zemin, `on-accent` metin. İkincil: `surface-2`, `ink` (beyaz yüzey üstünde); pembe zeminde ikincil eylem `surface` + `ink` (2.1). Metin düğmesi: `accent`. Yıkıcı: `danger`. Yükseklik 52 (tam genişlik) / 44 / 32 (çip; dokunma alanı 44'e genişletilir). Basınca 0,96 ölçek (`ease-spring`). Metne ok (→) eklenmez. |
| **Adımlayıcı ve hızlı miktarlar** | −/+ adımlayıcı; "+150", "+250", "+500" çipleri; özel bardaklar. |
| **Bölümlü seçici** | Hap biçimli iz (`surface-2`, 40 yükseklik); seçili öğe `surface` hap + `shadow-thumb`, kayan gösterge. |
| **Anahtar (toggle)** | Safari 17.4+ `<input type="checkbox" switch>` (native görünüm); diğer tarayıcılarda aynı görünümlü özel anahtar. Açık rengi `sage-mid` (beyaz üstünde ≥3:1, arayüz bileşeni eşiği). |
| **Ölçek seçici (1–5)** | Ruh hali, enerji, açlık/tokluk, kalite: 5 büyük düğme, Lucide ikon + metin etiketi; seçili olan aile `fill` + `ink` kenar. |
| **Çip / etiket** | Hap; aile `fill` zemin + aile `ink` ikon ve metin. Seçilince onay ikonu da çıkar (yalnızca renk değil). |
| **Sayı girişi** | `inputmode="decimal"`; virgül ve nokta kabul; birim soneki; ≥16 px; `surface-2`, `radius-sm`. |
| **Tarih / saat** | Native `type="date"` / `type="time"` (iOS çarkları); hazır seçenekler: "Şimdi", "15 dk önce", "Dün". |
| **Bildirim (toast)** | Kapsülün 12 üstünde; `ink` zemin, `bg` metin, eylem `accent-fill`; `radius-md`; 4 sn; tek seferde bir tane; "Geri al" eylemi; `aria-live="polite"`. |
| **Üst bant (hatırlatma)** | Uygulama açıkken üstte; dokununca ilgili eylem; yukarı kaydırarak kapatma. |
| **Boş durum** | 88 px **çiçek** rozet (aile `fill`) içinde 40 px aile `ink` ikon + tek cümle + birincil eylem. |
| **Not kutusu** | Dürüstlük ve uyarı notları: aile `fill` zemin + aile `ink` metin ve ikon, `radius-sm`. |
| **İskelet** | Yalnızca 150 ms'den uzun süren yüklemelerde (modül parçası, analiz hesabı); yuvarlak bloklar, 1,2 sn yavaş opaklık nabzı; azaltılmış harekette sabit. |
| **Grafik kabı** | `ChartFrame` (`design/charts`, tembel parça): başlık (`SectionTitle`) + isteğe bağlı dönem seçici + grafik + "Tablo olarak göster" (aynı veri `<table>` olarak; WCAG eşdeğeri). Tek seride lejant yok, başlık seriyi söyler. Yalnızca yatay en fazla 3 kılavuz çizgisi (`hairline`, düz); eksen metni `ink-3` 12 pt, `font-rounded` tabular; metinler asla seri renginde değil. Seriler `mid`. **Çubuk** ≤ 24 px kalın, veri ucunda 4 px yuvarlak, tabanda düz, komşu çubuklar arasında ≥ 2 px boşluk. **Çizgi** 2 px yuvarlak uç; işaretçi r ≥ 4 + 2 px `surface` halka. **Hedef çizgisi** `ink-3` kesikli (eşik anlamı). Dokununca/odakta değer kartı: değer önde (`ink`, kalın), etiket ikincil; çubukta işaret, çizgide dikey imleç. Azaltılmış harekette çizim animasyonu yok. |
| **Takvim** | Üstte Ay / Hafta / Gün bölümlü seçicisi, altında başlık + `accent-fill` gezinme düğmeleri. **Ay:** `surface` kart, `radius-lg`; hafta sonu başlıkları `accent`. Hücre min 44×44, rakam `font-rounded`; bugün 2 px `accent` halka + `accent` rakam; seçili gün `accent` **çiçek** + `on-accent` rakam; altında en fazla 3 modül noktası (aile `ink`) + "+"; döngü katmanı §2.6. Katman çipleri (modül başına; açık = aile `fill` + nokta + onay, kapalı = `surface` + boş halka) cihazda hatırlanır. Altında **gün ayrıntısı**: Plan (renkli satırlar), Kayıtlar (zaman çizelgesi), "Bu güne ekle" çipleri (geçmiş güne kayıt; gelecekte yalnızca görev). **Hafta (2.1):** telefonda 7 sütun sıkışmasın diye alt alta 7 gün şeridi (`surface` kart; solda gün adı + `font-display` rakam, bugün `accent` halka); öğeler aile `fill` satırları. |
| **Planlayıcı gün ızgarası** (M03) | `surface` kart; 1 dakika = 1 CSS pikseli (24 saat = 1440); solda `font-rounded` saat etiketleri, `hairline` saat çizgileri; alışılmış uyku `lavender-fill` %45, iş saatleri `sky-fill` %40 bandı (etiketli); geçmiş saatler soluk; şimdi çizgisi 2 px `accent` + nokta. Bloklar aile `fill` zemin + 4 px aile `ink` sol kenar (görev listesinin rengi, rutin zaman diliminin rengi; listesiz görev gül), başlık `text-footnote` kalın, saat `text-caption`; çakışanlar yan yana sütunlar; gece yarısını aşan blok kesik kenarla iki günde. Basılı tut (250 ms, 5 px) → sürükle (15 dk adım), alt kenar tutamacı → süre; sürüklenen blok 1,03 ölçek + `shadow-bar`; ekran kenarında kendiliğinden kayar. **Saatsiz görev tepsisi** başlığın altında yapışkan, çipler sürüklenip saate bırakılır. Erişilebilir eşdeğer: blok/çipe dokununca görev düzenleyicisi (tarih, saat, süre alanları). |
| **Görev satırı** (M04) | Solda 24 px halka (liste rengi `ink`, listesiz `ink-3`), dokununca `sage-pop` dolup onaylanır; başlık `text-body`; meta satırı `text-footnote` `ink-3`: saat (saat ikonu), "Gecikti" (`surface-2` hap, kırmızı değil), liste hapı (aile `fill`/`ink`), tekrar ikonu, alt görev "2/5", etiketler. Sağda öncelik bayrağı (yüksek `rose-ink`, orta `sand-ink`, düşük `sky-ink`; metin etiketiyle). Sağa kaydır = tamamla, sola = sil / ertele; uzun bas = aynı eylemlerin menüsü. |
| **Alışkanlık kartı ve işareti** (M06) | Kart aile `fill`, `radius-lg`: beyaz çiçek rozetinde simge, ad (`font-display` `title-3`), sıklık; sağda işaret: yapılmadıysa beyaz daire + aile `ink` ilerleme yayı (sayılı/süreli için değer), yapıldıysa aile `pop` **5 yapraklı çiçek** + onay (`on-pop`). Ana rakam son 30 gün tutarlılığı (`font-display` `num-display-m`), ikincil seri ("Seri: 3 hafta"); altta 14 günlük şerit (yapıldı = aile `ink`, kısmen = aile `pop`, izin/korunan = kesikli kenar, yapılmadı = `surface`). Zor gün düğmeleri `lavender-fill`/`lavender-ink`, açıkken `lavender-ink` + `on-accent`. |
| **Döngü özeti** (M09) | Gül `fill` kahraman kart: `rose-pop` 5 yapraklı çiçek rozet, "Döngünün 11. günü" (`font-display` `title-1`), evre (`rose-ink` kalın) + kısa açıklama; beyaz iç kartlarda sonraki regl (en olası gün `font-display` + "Tahmini aralık") ve doğurganlık penceresi (`sky-ink` başlık, tahmini ovülasyon, sabit uyarı metni `rose-ink` kalın). "Regl başladı / bitti" birincil, "Bugünü kaydet" `surface` düğme. Notlar (hormonal leylak, düzensizlik ve olası eksik kayıt ayçiçeği, nazik yönlendirme gül, kapatılabilir) not kutusu biçiminde; kırmızı alarm yok. |
| **Rutin kartı ve çalıştırma modu** (M05) | Zaman diliminin rengi: sabah ayçiçeği, öğle gök, akşam leylak, özel saat nane. Kartta adım hapları (bitenler aile `ink` + `on-accent`). Çalıştırma modu büyük panel: adım çubukları, aile `fill` kartta "Adım 2/5" + `font-display` `title-1` adım metni + isteğe bağlı sayaç (`num-display-l`, başlat/duraklat/sıfırla); "Tamam" birincil, "Önceki adım" / "Atla" metin düğmeleri; sonda çiçek rozetli "Rutin tamamlandı" ve düzeltilebilir adım listesi. |
| **Yıllık ısı haritası** | 31 sütun × 12 satır; hücre 9 px, aralık 2 px (361 pt'ye sığar); §2.7 ölçeği. |
| **Zaman çizelgesi öğesi** | Saat (`text-footnote`, tabular, `ink-3`) + modül ikon çipi + metin + değer; dikey `hairline` bağlantı. |
| **Check-in akışı** | Büyük alt panel; adım noktaları (gerçek bir sıra olduğu için); her adımda "Atla". |
| **Kurulum rehberi** | Tarayıcıda açılınca tam ekran; uygulama ikonu, `font-display` başlık, Safari paylaş ikonu (Lucide `share`) ile 3 numaralı adım. |
| **Onay sayfası** | Yıkıcı eylemler için iOS eylem sayfası tarzı; tüm verileri silmede `SİL` yazma kutusu. |

## 8. Hareket

| Token | Değer | Kullanım |
|---|---|---|
| `duration-fast` | 120 ms | Basma geri bildirimi, sekme değişimi (çapraz geçiş) |
| `duration-base` | 200 ms | Anahtar, çip, küçük durum değişimi, Hızlı Ekle dönüşü |
| `duration-medium` | 320 ms | Sayfa geçişi, tek yaprağın açılması |
| `duration-slow` | 500 ms | Grafik ilk çizimi |
| `stagger-petal` | 18 ms | Gün Çiçeği yaprakları arası gecikme |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Genel |
| `ease-decelerate` | `cubic-bezier(0, 0, 0, 1)` | Giriş |
| `ease-accelerate` | `cubic-bezier(0.3, 0, 1, 1)` | Çıkış |
| `ease-spring` | `cubic-bezier(0.34, 1.4, 0.64, 1)` | Dokunuş tepkisi ve yaprak açılması: hafif sekme |
| `spring-sheet` | stiffness 380, damping 36 | Alt panel |
| `spring-press` | stiffness 600, damping 30 | Düğme basma |
| `spring-water` | stiffness 120, damping 18 | Su seviyesi |

- **Sayfa geçişi:** iOS tarzı yatay itme (yeni sayfa sağdan, önceki %30 paralaks). Sekmeler arası yalnızca çapraz geçiş.
- **Kutlama:** hedef tamamlanınca halkada tek yumuşak nabız + bildirim. Konfeti yok.
- **Azaltılmış hareket:** tüm konum/ölçek/dönüş animasyonları 150 ms opaklık geçişine dönüşür; çiçek açılması ve dalga yok.
- Her bölümün kaydırınca "yukarı kayarak belirme" animasyonu ve her kartta hover geçişi **kullanılmaz**.

## 9. Etkileşim ve jestler

- **Kaydırma eylemleri** yalnızca liste satırlarında; ana içerikte yatay kaydırmalı karusel yok (sistem geri jestiyle çakışır).
- **Uzun basma:** bağlam menüsü (düzenle, kopyala, sil) ve widget düzenleme moduna giriş.
- **Sürükle-bırak:** dokunmada 250 ms bekleme + 5 px tolerans (kaydırmayla çakışmaz); sürüklenen öğe 1,03 ölçek ve gölge;
  Uygulama: `SortableList` / `SortableItem` (`design/sortable`, dnd-kit varsayılanları bu kuralla aynı). Klavye: boşluk ile
  tut, oklarla taşı, boşlukla bırak, Escape ile vazgeç. Ekran okuyucu yönergesi, duyurular ve rol açıklaması
  ("sürüklenebilir") Türkçedir.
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

- **Lucide React**, çizgi kalınlığı **2** (Fraunces'in dolgun başlıklarıyla dengeli); boyutlar 16 / 20 / 24 / 28. İkonlar
  metin rengini (`currentColor`) alır.
- Etkin sekme ikonu: Lucide'de dolu varyant olmadığından aynı ikon `currentColor` ile %18 opak dolgu + 2,25 çizgi kalınlığı.
- Emoji ikon olarak **kullanılmaz**.
- Ruh hali ölçeği: Lucide yüz ikonları (`face-angry`, `face-slightly-frowning`, `face-neutral`, `face-slightly-smiling`,
  `face-grinning`) + metin etiketi. (lucide-react 1.94'te eski `angry/frown/meh/smile/laugh` adları kaldırıldı.)
- Modül ikonları: su `glass-water`, uyku `moon`, döngü `flower-2`, ruh hali `face-slightly-smiling`, kafein `coffee`, egzersiz `activity`,
  beslenme `utensils`, ilaç `pill`, kilo `scale`, alışkanlık `repeat`, rutin `list-checks`, görev `circle-check`,
  planlayıcı `calendar-clock`, günlük `notebook-pen`, hedef `target`, odak `timer`. Adlar lucide-react 1.94'te doğrulandı
  (Faz 0); eşleme `src/design/moduleIcons.ts`. Uyarı ikonu: `triangle-exclamation-point`, çöp: `trash`.
- Gün Çiçeği şimdi işareti: `sun` / `moon`.

## 12. Erişilebilirlik kontrol listesi

- [ ] Metin kontrastı ≥4,5:1, büyük metin ve anlamlı grafik öğeleri ≥3:1 (§2.5 tablosu)
- [ ] Dokunma alanları ≥44×44
- [ ] Tüm ikon düğmelerinde erişilebilir ad
- [ ] Odak görünür (`accent` 2 px halka, 2 px boşluk)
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
- **1.0'ın görünümüne dönüş:** gri-lila zemin üstünde renksiz beyaz iOS ayar listeleri, küçük gri bölüm başlıkları,
  her şeyi tek soluk lavantayla boyamak
- Koyu temayı veya tema seçicisini geri getirmek (kullanıcı kararı, 19 Ara)
- Bütün arayüzü pembeye boğmak; ahududu vurgu, renk modül ailelerinden gelir (§2.4 kural 7)
- Çiçek motifini §1'deki yerlerin dışına taşımak; kalp, kelebek, yıldız gibi ek süsler
- Çocuksu öğeler: maskot, balon yazı, emoji, konfeti
- Sıcak krem zemin + yüksek kontrastlı serif + kiremit vurgu kombinasyonu
- Dekoratif gradyan yıkamaları, dokular, rastgele blur
- Aynı yarıçap ve aynı gri gölgeli birbirinin aynı beyaz kart ızgarası
- Tümü büyük harf etiketler, başlık üstü küçük etiketler, ortası noktalı meta dizileri, düğme metnine ok
- Her bölümde kendiliğinden giriş animasyonu
- Kırmızı "başarısız" vurguları, utandırıcı dil

## 15. Tailwind v4 eşlemesi

- Token'lar `src/design/tokens.css` içinde CSS değişkeni olarak tanımlanır; `@theme inline` ile Tailwind yardımcı
  sınıflarına bağlanır (`bg-surface`, `text-ink-2`, `bg-sage-fill`, `text-sky-ink`, `rounded-lg`…).
- Tek tema (2.1): token'lar `:root`'ta; `color-scheme: light` ve `<meta name="color-scheme" content="light">` iOS koyu
  modunda native denetimlerin de açık kalmasını sağlar. `dark:` öneki ve tema başlangıç betiği yoktur.
- Bileşen sınıflarında ham hex, `px` font boyutu veya keyfi süre (`duration-[437ms]`) kullanılmaz; lint kuralıyla
  denetlenir (`scripts/check-structure.mjs`, Faz 0).
- Tailwind'in varsayılan renk paleti kaldırılmıştır (`--color-*: initial`); yalnızca bu dosyadaki renkler sınıf üretir.
- Süreler `duration-fast|base|medium|slow` yardımcılarıyla; JS animasyonları `src/design/motion.ts` token'larını kullanır.
- Güvenli alan: `pt-safe`, `pb-safe`; sekme kapsülü payı: `pb-tabbar`, `--tabbar-clearance`; malzeme: `material`,
  `material-bar`; sayılar: `tabular`.
- Yazı: `font-display` (Fraunces; `SOFT`/`WONK` ayarları `--font-display--font-variation-settings` ile sınıfa gömülü),
  `font-sans`, `font-rounded`, `font-serif`.
- Renk: `bg-accent`, `text-accent`, `bg-accent-fill`, `text-on-accent`, `text-on-pop`, aile başına `*-fill`, `*-mid`,
  `*-ink`, `*-pop` (ör. `bg-sun-fill`, `fill-rose-pop`). Statik sınıf eşlemesi `src/design/family.ts`.
- Çiçek biçimi: `src/design/shapes.ts` (`bloomPath`, `petalPath`) ve `Bloom` bileşeni.
