# Beyz Routine&Care — Ürün Gereksinimleri (PRD)

| | |
|---|---|
| Sürüm | 1.0 (planlama onayı) |
| Tarih | 17 Aralık 2026 |
| Durum | Onaylandı. Faz 0 ✅, Faz 1 iPhone günü bekliyor, Faz 2 geliştirmesi (19 Ara) |
| İlgili dokümanlar | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DATABASE.md](DATABASE.md), [ROADMAP.md](ROADMAP.md), [TASKS.md](TASKS.md) |

---

## 1. Özet

Beyz Routine&Care; kişisel yaşam yönetimi, sağlık takibi, alışkanlık yönetimi ve günlük planlamayı tek bir uygulamada
birleştiren, **iPhone öncelikli, çevrimdışı çalışan, verisi yalnızca cihazda duran** bir PWA'dır. GitHub Pages'te
yayınlanır ve Safari → Paylaş → Ana Ekrana Ekle ile native bir uygulama gibi kullanılır.

Ürünün omurgası tek bir döngüdür: **Planla → Kaydet → Anla.**

- **Sabah check-in (≈30 sn):** uyku, enerji, günün niyeti, bugünkü plan.
- **Gün içinde:** Hızlı Ekle ile 1–2 dokunuşta kayıt (su, kahve, ilaç, ruh hali, görev…).
- **Akşam check-in:** ruh hali, kısa günlük, yarının tek önceliği.
- **Haftalık yansıma:** kişisel örüntüler ve öneriler.

23 modül bu döngüye takılan "takipçiler"dir. Kullanılmayan modül arayüzde görünmez ve kodu yüklenmez.

## 2. Kullanıcı ve bağlam

| Konu | Karar |
|---|---|
| Kullanıcı | **Tek kişi, kişisel kullanım.** Hesap, giriş, çoklu kullanıcı yok. |
| Cihaz | iPhone, **iOS 26** (test hedefi). iOS 16.4+ üzerinde temel işlevler çalışır; yeni özellikler yoksa sessizce devre dışı kalır. Android ve masaüstü tarayıcılar uyumlu. |
| Dil | Türkçe. Tüm metinler çeviri anahtarlarıyla yazılır; ileride çoklu dil eklenebilir. |
| Birimler | Metrik (ml, L, kg, cm). 24 saat biçimi, Türkçe sayı biçimi (`1.250 ml`, `1,2 L`). |
| Bağlantı | Uygulama internet olmadan tam çalışır. Ağ yalnızca uygulama güncellemesi için kullanılır. |

## 3. Ürün ilkeleri

1. **Önce döngü, sonra modül.** Her özellik, Planla → Kaydet → Anla döngüsünü hızlandırıyorsa vardır.
2. **İki dokunuş kuralı.** En sık kayıtlar (su, kahve, ruh hali, ilaç alındı) en fazla iki dokunuşla tamamlanır.
3. **Suçlamayan ton.** Ceza, kırmızı alarm, "seriyi kaybettin" baskısı yok. Esnek seriler ve zor gün modu var.
4. **Dürüst arayüz.** Çalışmayan bir şeyi çalışıyormuş gibi göstermez (ör. uygulama kapalıyken bildirim).
   Tahminler ve kesin kayıtlar görsel olarak ayrışır, belirsizlik açıkça gösterilir.
5. **Veri kullanıcınındır.** Varsayılan olarak cihazda kalır; sunucuya hiçbir sağlık verisi gönderilmez.
   Şifreli yedek, geri yükleme ve tümünü silme her zaman bir dokunuş uzaklıktadır.
6. **Kaynaklı sağlık hesapları.** Her öneri ve hesaplama güvenilir bir kaynağa bağlıdır ve uygulamada
   "Bu değer nereden geliyor?" ile gösterilir. Tıbbi teşhis veya tedavi önerisi üretilmez.
7. **Yeterli veri yoksa çıkarım yok.** İlişkiler neden-sonuç olarak sunulmaz.
8. **Native his.** iOS'un yazı tipleri, hareketleri, alt panelleri ve güvenli alanlarıyla uyumlu.

## 4. Kapsam

### 4.1 Sürüm sınırları

| Sürüm | İçerik | Fazlar |
|---|---|---|
| **MVP** | Dört ana grup temel derinlikte: günlük yaşam çekirdeği, temel sağlık kayıtları, döngü takibi, bakım ve beden | Faz 0–4 |
| **1.0** | MVP + günlük/notlar, hedefler, Pomodoro, analiz ve öneri motoru, bildirim yönetimi ve cila | Faz 5–7 |
| **Sonrası** | Web Push (harici ücretsiz sunucu), ek diller ve [ROADMAP.md](ROADMAP.md) §4'teki birikmiş işler | — |

### 4.2 Kapsam dışı (bilinçli kararlar)

- Hesap sistemi, bulut senkronizasyonu, çoklu cihaz (şema ileride senkronizasyona uygun tasarlanır).
- Uygulama kilidi (PIN / Face ID) — kullanıcı tercihi: iPhone kilidi yeterli.
- Kalori ve makro sayımı, besin veritabanı.
- iOS köprüleri: ana ekran rozeti, .ics takvim köprüsü, Apple Health içe aktarma.
- Uygulama kapalıyken bildirim (MVP ve 1.0'da yok; Web Push sonraki aşama).
- Ücretli yapay zekâ API'leri, uzak analiz, telemetri, reklam, üçüncü taraf betikler.
- Harici takvim entegrasyonu (Google/iCloud), ilaç etkileşim kontrolü, doz önerisi.

## 5. Bilgi mimarisi

### 5.1 Alt navigasyon

| # | Sekme | İçerik |
|---|---|---|
| 1 | **Bugün** | Ritim Kadranı, bağlama göre öne çıkan kart, özelleştirilebilir widget'lar, check-in istemleri, günün zaman çizelgesi |
| 2 | **Takvim** | Ay / hafta / gün görünümü, modül katmanları, döngü katmanı, planlayıcı (gün ve hafta) |
| 3 | **Hızlı Ekle** | Ortadaki yükseltilmiş düğme. Doğal dil girişi + etkin modüllerin hızlı eylemleri (alt panel olarak açılır) |
| 4 | **Analiz** | Modül grafikleri, ilişkiler, yıllık ısı haritası, haftalık yansımalar, öneriler, doktor görüşmesi özeti |
| 5 | **Profil** | Profil bilgileri, modüller, hatırlatmalar, veri ve yedekleme, kaynaklar, hakkında (tek tema; görünüm ayarı yok — kullanıcı kararı 19 Ara) |

Modül ekranlarına (Su, Uyku, Döngü, Görevler…) Bugün widget'larından, Takvim'den ve Profil → Modüller'den ulaşılır.
Tüm modül ekranları ortak bir düzeni izler: **özet → kayıtlar → grafikler → ayarlar**.

### 5.2 Modül listesi ve kimlikleri

Kullanıcının istediği 23 modül, izlenebilirlik için `M01–M23` olarak numaralandırılmıştır. Onaylanan yaratıcı
özellikler `X01–X14` olarak eklenmiştir.

| Kod | Modül | Tür | Faz |
|---|---|---|---|
| M01 | Kişiselleştirilmiş onboarding | Çekirdek | 1 |
| M02 | Özelleştirilebilir günlük dashboard | Çekirdek | 1 |
| M03 | Günlük ve haftalık planlayıcı | Seçilebilir (`planner`) | 2 |
| M04 | Görev yönetimi | Seçilebilir (`tasks`) | 2 |
| M05 | Tekrarlayan rutinler | Seçilebilir (`routines`) | 2 |
| M06 | Alışkanlık takibi | Seçilebilir (`habits`) | 2 |
| M07 | Su takibi | Seçilebilir (`water`) | 1 |
| M08 | Uyku takibi | Seçilebilir (`sleep`) | 1 |
| M09 | Menstrual döngü takibi | Seçilebilir (`cycle`) | 3 |
| M10 | Ruh hali ve enerji | Seçilebilir (`mood`) | 1 |
| M11 | Kilo ve vücut ölçüleri | Seçilebilir (`body`) | 4 |
| M12 | İlaç ve vitamin hatırlatmaları | Seçilebilir (`meds`) | 4 |
| M13 | Kafein takibi | Seçilebilir (`caffeine`) | 1 |
| M14 | Egzersiz takibi | Seçilebilir (`exercise`) | 4 |
| M15 | Beslenme günlüğü | Seçilebilir (`nutrition`) | 4 |
| M16 | Kişisel günlük ve notlar | Seçilebilir (`journal`) | 5 |
| M17 | Hedef yönetimi | Seçilebilir (`goals`) | 5 |
| M18 | Pomodoro ve odaklanma | Seçilebilir (`focus`) | 5 |
| M19 | İnteraktif takvim | Çekirdek | 2 |
| M20 | İstatistikler ve grafikler | Çekirdek | 1 (temel), 6 (tam) |
| M21 | Kişiselleştirilmiş öneri motoru | Çekirdek | 6 |
| M22 | Bildirim yönetimi | Çekirdek | 1 (motor), 7 (yönetim) |
| M23 | Veri yedekleme ve geri yükleme | Çekirdek | 0 (iskelet), 7 (tam) |

| Kod | Yaratıcı özellik | Bağlı olduğu yer | Faz |
|---|---|---|---|
| X01 | Sabah / akşam check-in | Bugün | 1 |
| X02 | Türkçe doğal dille Hızlı Ekle | Hızlı Ekle | 1 (temel), 2+ (genişler) |
| X03 | Günün zaman çizelgesi | Bugün, Takvim | 1 |
| X04 | Bağlama (saate) duyarlı dashboard | Bugün | 1 (öne çıkan kart), 6 (saate göre düzenler) |
| X05 | Kafein eğrisi + son kahve saati | M13 | 1 |
| X06 | Eğilim kilo + sayıları gizle | M11 | 4 |
| X07 | Döngü fazı farkındalığı | M09, Bugün | 3 |
| X08 | İlaç stok takibi | M12 | 4 |
| X09 | Doktor görüşmesi özeti | Analiz | 6 |
| X10 | Esnek seriler + zor gün modu | M06, Bugün | 2 |
| X11 | Haftalık yansıma | Analiz, Bugün | 5 |
| X12 | Yıllık ısı haritası (ruh hali / döngü / alışkanlık) | Analiz | 6 |
| X13 | Cihazda üretilen odak sesleri | M18 | 5 |
| X14 | "Bu öneri neden?" paneli | M21 | 6 |

## 6. Çekirdek akışlar

### 6.1 Kurulum kapısı (Faz 0)

Safari ile ana ekran uygulamasının depolaması **ayrıdır** ve ana ekrana eklerken veriler kopyalanmaz [R16].
Bu yüzden:

- iOS'ta tarayıcı sekmesinde açılınca önce **"Ana Ekrana Ekle" rehberi** gösterilir (adım adım, iOS 26 ekranlarıyla).
- Onboarding yalnızca ana ekran uygulamasında (standalone) başlar.
- "Yine de tarayıcıda dene" seçeneği vardır; seçilirse verilerin ana ekran uygulamasına taşınmayacağı açıkça yazılır.
- Android/masaüstünde tarayıcıda kullanım serbesttir; destekleyen tarayıcılarda kurulum önerilir.

### 6.2 Sabah ve akşam check-in (X01)

| | Sabah | Akşam |
|---|---|---|
| Görünme aralığı (varsayılan) | Gün başlangıcı – 12:00 | 18:00 – gün sonu |
| Adımlar | Uyku (alışkanlık saatleriyle önceden dolu) → enerji (1–5) → ruh hali (isteğe bağlı) → günün niyeti (tek satır) → bugünün 3 önceliği → bugün alınacak ilaçlar | Ruh hali + enerji → günün özeti (günlüğe yazılır) → şükran (isteğe bağlı) → yarının tek önceliği (görev olur) → işaretlenmemiş alışkanlıklar |
| Kural | Her adım atlanabilir; hedef süre ≤ 30 sn; yalnızca etkin modüllerin adımları görünür | Aynı |
| Hatırlatma (uygulama açıkken) | Alışılmış uyanma + 30 dk (sabah aralığı içinde kalırsa) | Alışılmış yatış − 90 dk, en erken akşam aralığının başı |
| Faz 1 kapsamı | Uyku → enerji → ruh hali → niyet (öncelikler F2, ilaçlar F3) | Ruh hali + enerji → şükran (özet günlüğü, yarının önceliği ve alışkanlıklar ilgili fazlarda) |
| Faz 2 ekleri | + bugünün 3 önceliği (bugünün görevlerinden seçilir veya eklenir) | + yarının tek önceliği (yarına yüksek öncelikli görev) → işaretlenmemiş alışkanlıklar |

Kabul: check-in yarıda bırakılırsa girilen adımlar kaydedilmiş olur; aynı gün tekrar açılınca kaldığı yerden devam eder.

### 6.3 Hızlı Ekle (X02)

- Ortadaki düğme alt paneli açar. En üstte doğal dil alanı: *"Ne eklemek istersin?"*
- Altında etkin modüllerin hızlı eylemleri (Su +250 ml, Kahve, Ruh hali, İlaç aldım, Görev, Not, Kilo, Uyku,
  Regl başladı/bitti, Egzersiz, Öğün), son kullanılanlar ve saate göre önerilen eylemler.
- Doğal dil ayrıştırıcı **cihazda, kural tabanlı** çalışır. Desteklenen kalıplar (Faz 1):

| Örnek | Sonuç |
|---|---|
| `2 bardak su`, `500 ml su`, `1,5 litre su` | Su kaydı (bardak = varsayılan bardak hacmi) |
| `türk kahvesi`, `14:30 filtre kahve`, `2 çay` | Kafein kaydı (içecek kütüphanesinden) |
| `ruh halim 4`, `enerji 2` | Ruh hali / enerji kaydı |
| `23:30-07:10 uyudum` | Uyku oturumu (gece yarısını aşan aralık doğru işlenir) |
| `kilo 62,4` | Kilo ölçümü |
| `yarın 10'da diş hekimi`, `cuma fatura öde`, `2 saat sonra annemi ara` | Tarih/saatli görev |
| Tanınmayan metin | Görev (başlık = metin) — kullanıcı türünü değiştirebilir |

- Ayrıştırma sonucu kaydetmeden önce **çip önizlemesi** olarak gösterilir (`Su · 500 ml · şimdi`); yanlış tahmin
  sessizce kaydedilmez.
- Her kayıttan sonra **"Geri al"** içeren bildirim (toast) gösterilir.

Kabul: Türkçe ek kalıpları (`10'da`, `pazartesiye`, `saat 9'da`) ve büyük/küçük `İ/ı` doğru tanınır;
10 örnek cümlelik test setinin tamamı doğru türe ayrışır.

### 6.4 Günün zaman çizelgesi (X03)

Günün tüm kayıtları (su, kafein, ruh hali, ilaç, görev tamamlama, egzersiz, öğün, uyku…) tek kronolojik akışta, saat
gruplarıyla gösterilir. Sola kaydırma: sil (geri al ile). Dokunma: düzenle. Modüle göre süzme yapılabilir.

### 6.5 Haftalık yansıma (X11)

- Varsayılan gün: Pazar 18:00 sonrası (ayarlanabilir). Bugün ekranında kart olarak çıkar, zorunlu değildir.
- İçerik: uyku ortalaması, su ortalaması, ruh hali eğilimi, alışkanlık tutarlılığı, tamamlanan görevler,
  döngüye ilişkin notlar, yeterli veri varsa tek bir öne çıkan bulgu, bir yansıma sorusu, gelecek haftanın odağı.
- Yansıma kaydedilir; geçmiş yansımalar Analiz'de listelenir.

## 7. Modül gereksinimleri

> Her modül için **Kabul** maddeleri, ilgili fazın test ve doğrulama listesine girer ([TASKS.md](TASKS.md)).

### M01 — Kişiselleştirilmiş onboarding

Tüm adımlar isteğe bağlıdır ve atlanabilir. Adımlar sıralıdır, ilerleme göstergesi vardır.

1. **Hoş geldin + gizlilik sözü:** "Verilerin bu cihazda kalır."
2. **Hitap:** isim (isteğe bağlı).
3. **Modül seçimi:** gruplanmış anahtarlar + hazır setler ("Hepsi", "Sağlık odaklı", "Planlama odaklı", "Özel").
   Seçilmeyen modüller hiçbir yerde görünmez; sonradan Profil → Modüller'den açılabilir.
4. **Temel profil:** doğum tarihi, cinsiyet (*Kadın / Erkek / Diğer / Belirtmek istemiyorum*), boy, kilo, hedef kilo
   (yalnızca M11 açıksa), aktivite seviyesi (*hareketsiz / hafif / orta / yüksek*).
5. **Ritim:** alışılmış uyku ve uyanma saatleri, çalışma günleri ve saatleri (veya "düzensiz"), gün başlangıcı (varsayılan 04:00).
6. **Kişisel hedefler:** öneri listesinden seçim (daha iyi uyku, daha fazla su, düzenli hareket, stres azaltma,
   döngüyü anlama, odaklanma…) + serbest hedef. Seçimler M06/M17 için öneri tohumu olur.
7. **Döngü (M09 açıksa):** son regl başlangıç tarihi, ortalama kanama süresi, ortalama döngü uzunluğu,
   döngü düzeni (*düzenli / biraz düzensiz / düzensiz / bilmiyorum*), hormonal doğum kontrolü (isteğe bağlı).
   Tahminlerin doğum kontrolü amacıyla kullanılamayacağı uyarısı bu adımda gösterilir.
8. **Modül kurulumu:** su hedefi önerisi (döküm ve kaynakla, düzenlenebilir), alışılmış içecekler, ilaçlar (şimdi/sonra).
9. **Gerçekçi beklentiler:** hatırlatmaların yalnızca uygulama açıkken göründüğü; düzenli şifreli yedeğin neden önemli olduğu.
10. **Bitti:** Bugün ekranı, ilk gün ipuçları (boş durumlar).

- **Döngü takibi cinsiyet seçiminden bağımsızdır**; cinsiyet "Kadın" seçilmeden de açılabilir.
- Cinsiyet yalnızca su hedefi önerisi gibi kaynaklı hesaplarda kullanılır; "Belirtmek istemiyorum" seçilirse
  kaynakların orta noktası kullanılır ve bu açıkça yazılır.

Kabul: onboarding tamamen atlanırsa uygulama varsayılan "Sağlık odaklı" modül setiyle çalışır; her alan Profil'den
sonradan düzenlenebilir.

### M02 — Özelleştirilebilir günlük dashboard (Bugün)

- **Başlık:** büyük başlık saate göre selamlama (Günaydın / İyi günler / İyi akşamlar; ad biliniyorsa "Günaydın, Beyz"),
  altında tarih; kaydırınca satır içi başlık "Bugün".
- **Ritim Kadranı (imza öğesi, görünümü "Gün Çiçeği"):** 24 yapraklı gün çiçeği — dış ince halka döngü ilerlemesi (M09),
  gece uyku yayı (M08), ilaç/rutin/görev işaretleri (M12/M05/M04), kafein işaretleri (M13), merkezde su dolumu (M07),
  "şimdi" işareti. Kapalı modüllerin katmanı çizilmez. Ayrıntılı tasarım: [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) §6.
- **Öne çıkan kart (X04):** saate göre en ilgili tek kart (sabah check-in, sıradaki ilaç, akşam check-in, yatma hazırlığı).
- **Widget alanı:** iki sütunlu ızgarada S (1×1), M (2×1), L (2×2) boyutlu widget'lar; "Düzenle" moduyla veya uzun basarak
  sürükle-bırak sıralama; widget ekle/çıkar/boyut değiştir. Düzen cihazda saklanır.
- **Widget kataloğu (Faz'a göre eklenir):** Su, Uyku, Ruh hali, Kafein, Döngü, İlaçlar, Alışkanlıklar, Görevler, Rutin,
  Kilo, Egzersiz, Hedef, Odak, Günlük istemi, Öneri.
- **Zaman çizelgesi (X03)** widget alanının altında.

Kabul: sürükleme dikey kaydırmayla çakışmaz (dokunmada bekleme süresi + tolerans); düzen değişikliği uygulama yeniden
açıldığında korunur; kapalı modülün widget'ı katalogda görünmez.

### M03 — Günlük ve haftalık planlayıcı

- **Gün görünümü:** saat ızgarası; rutin blokları, saatli görevler, ilaç işaretleri, uyku penceresi ve çalışma saatleri
  (gölgeli) birlikte görünür. Zamanlanmamış görevler alttaki tepside durur; sürükleyerek saat bloğuna yerleştirilir
  (time-blocking). Blok kenarından sürükleyerek süre değiştirilir.
- **Hafta görünümü:** 7 sütun; görevler günler arasında sürüklenir; haftanın odağı ve hedef özeti.
- Çakışan bloklar yan yana gösterilir; geçmiş saatler soluklaşır.

Kabul: bir görev tepsiden 14:00'e sürüklenince `scheduledStart` atanır ve takvimde aynı saatte görünür;
gece yarısını aşan bloklar iki güne bölünmüş olarak doğru gösterilir.

Faz 2 kararları: planlayıcının görünümleri Takvim sekmesindedir (Gün ve Hafta); Planlayıcı modülü açıkken sürükleme, süre
değiştirme ve saatsiz görev tepsisi etkinleşir, kapalıyken görünümler salt okunurdur. Telefonda hafta 7 sütun yerine alt
alta 7 gün şeridi olarak gösterilir. Haftanın odağı ve hedef özeti Hedefler ve Haftalık yansıma ile Faz 5'te gelir.

### M04 — Görev yönetimi

- **Alanlar:** başlık, not, tarih (isteğe bağlı), saat (isteğe bağlı), öncelik (yok/düşük/orta/yüksek), liste, etiketler,
  alt görevler, tahmini süre, hatırlatma, tekrar kuralı.
- **Tekrarlayan görevler:** her gün, haftanın belirli günleri, ayın belirli günü, yıllık, her N günde ve
  "tamamlandıktan N gün sonra". Tamamlama geçmişe yazılır ve sonraki tarih hesaplanır.
- **Görünümler:** Bugün (bugün + gecikmiş), Yaklaşan, Listeler, Tamamlananlar.
- **Hareketler:** sağa kaydır = tamamla; sola kaydır = ertele / sil (geri al ile); uzun bas = menü.
- Gecikmiş görevler kırmızıyla değil, nötr "gecikti" etiketiyle gösterilir.

Kabul: "her ayın 31'i" gibi kurallar kısa aylarda ayın son gününe düşer; tamamlanan tekrarlayan görev geçmişte görünür ve
istatistiğe girer.

### M05 — Tekrarlayan rutinler

- **Rutin:** ad, zaman dilimi (sabah/öğle/akşam/özel saat), günler, sıralı adımlar, hatırlatma.
- **Adımlar** isteğe bağlı süre içerir ve bir modül eylemine bağlanabilir (ör. "1 bardak su" adımı işaretlenince su kaydı,
  "D vitamini" adımı işaretlenince ilaç kaydı oluşur).
- **Çalıştırma modu:** adım adım tam ekran akış; isteğe bağlı adım zamanlayıcısı.
- Rutin tamamlama oranı gün bazında saklanır.

Kabul: bağlı adım işaretlenince ilgili modülde tek bir kayıt oluşur; işaret geri alınınca kayıt da geri alınır.

### M06 — Alışkanlık takip sistemi (+ X10)

- **Türler:** evet/hayır, sayısal (hedefli), süre (dakika).
- **Sıklık:** her gün, haftanın belirli günleri, haftada X kez, ayda X kez, her N günde.
- **Modül bağlantısı:** alışkanlık bir modül metriğine bağlanabilir ve otomatik işaretlenir
  (ör. "Su hedefine ulaş" → M07, "30 dk hareket" → M14).
- **Esnek seriler:** seri, başarılı *dönemlerle* sayılır (ör. "haftada 3 kez" için başarılı haftalar).
  "İzin günü" seriyi bozmaz. Ana gösterge **son 30 gün tutarlılık yüzdesi**dir; seri ikincildir.
- **Zor gün modu:** günü "zor gün / hasta / izinli" işaretlemek, o günün alışkanlık hedeflerini isteğe bağlı küçültür
  ve serileri korur. Bugün ekranından tek dokunuşla açılır.
- Kutlamalar sakin ve kısa: yalnızca hedef tamamlanınca, azaltılmış hareket ayarına uyarak.

Kabul: "haftada 3 kez" alışkanlıkta Pazartesi–Çarşamba 3 tamamlama haftayı başarılı yapar; zor gün işaretli bir gün
eksik kalan alışkanlık seriyi kırmaz.

### M07 — Su tüketimi takibi

**Kişisel hedef önerisi** (düzenlenebilir, döküm ve kaynakla gösterilir):

| Bileşen | Değer | Kaynak |
|---|---|---|
| Temel (içeceklerden) — kadın | 1,6 L/gün | EFSA 2010 toplam su yeterli alımı 2,0 L; ≈%20'si besinlerden [R1] |
| Temel (içeceklerden) — erkek | 2,0 L/gün | EFSA 2010 toplam su 2,5 L; ≈%20'si besinlerden [R1] |
| Temel — diğer / belirtilmemiş | 1,8 L/gün | İki değerin orta noktası (uygulamada açıkça "orta nokta" yazar) |
| Egzersiz eki | Kayıtlı egzersiz süresi × 0,4–0,8 L/saat (varsayılan 0,4 L/saat, yoğun egzersizde 0,6) | ACSM 2007 başlangıç aralığı [R3] |
| Gebelik | +0,3 L/gün | EFSA 2010 [R1] |
| Emzirme | +0,7 L/gün | EFSA 2010 (+600–700 ml) [R1] |

- Sıcak havada ihtiyacın arttığı bilgi notu olarak gösterilir (EFSA değerleri ılıman sıcaklık ve orta aktivite içindir [R1]);
  otomatik sayı eklenmez, kullanıcı hedefini yükseltebilir.
- Hedef 50 ml'ye yuvarlanır. "Önerilen" ve "Senin hedefin" ayrı gösterilir. NASEM 2004 [R2] karşılaştırma için bilgi
  ekranında yer alır.
- Uyarı notu: *"Sıvı kısıtlaması gerektiren bir durumun varsa doktorunun önerisini kullan."*
- **Hedef geçmişi** saklanır; geçmiş günlerin yüzdesi o günkü hedefe göre hesaplanır.

**İşlevler:** animasyonlu su göstergesi (kadran merkezinde ve modül ekranında dolum), hızlı ekleme düğmeleri,
özel bardak tanımlama (ad, hacim, ikon), kayıt düzenleme/silme, geçmiş (gün/hafta/ay), tüketim grafikleri,
uygulama içi hatırlatmalar (aralık ve sessiz saatlerle), hedefe ulaşma kutlaması (sakin).

Kabul: 23:00'teki kayıt gün başlangıcı 04:00 ise aynı güne, 03:30'daki kayıt önceki güne yazılır;
hedef değiştirilince geçmiş günlerin yüzdeleri değişmez.

### M08 — Uyku takibi

- **Oturum:** tür (gece / gündüz uykusu), başlangıç, bitiş, gece uyanıklıkları (başlangıç–bitiş listesi),
  kalite (1–5), etiketler (ör. geç ekran, alkol, stres), not.
- **Süre:** `bitiş − başlangıç − uyanıklıklar`. Gece yarısını aşan kayıtlar mutlak zaman damgalarıyla saklanır; yalnızca
  saat girilip bitiş saati başlangıçtan küçükse bitiş ertesi güne alınır.
- **Gün ataması:** gece uykusu **uyanılan güne**, gündüz uykusu kendi gününe yazılır.
- **Canlı mod:** "Uyuyorum" ve "Uyandım" düğmeleri zaman damgası kaydeder (uygulama kapansa da doğru çalışır).
- **Doğrulama:** gece uykusu 0–16 saat (14 saat üstünde onay sorulur), gündüz uykusu 4 saat üstünde onay sorulur;
  çakışan oturumlar engellenir.
- **Analizler:** ortalama süre, hedefe göre eksik (son 7 gün), düzen (uyku orta noktasının standart sapması),
  **sosyal jetlag** (iş günleri ile serbest günlerin uyku orta noktası farkı [R12]), gündüz uykusu sıklığı,
  kalite eğilimi, uyanıklık sayısı.
- **Hedef:** varsayılan alışılmış uyku süresidir; 7 saatin altındaysa "yetişkinler için ≥7 saat önerilir" bilgisi
  gösterilir [R6].

Kabul: 23:40 → 07:10 kaydı 7 sa 30 dk, uyanış gününe atanmış; 00:30–00:50 uyanıklık eklenince 7 sa 10 dk olur.

### M09 — Menstrual döngü takibi (+ X07)

**Kayıtlar:** regl başlangıcı ve bitişi, günlük kanama yoğunluğu (*lekelenme / hafif / orta / yoğun*), semptomlar
(kramp, baş ağrısı, şişkinlik, göğüs hassasiyeti, akne, yorgunluk, iştah değişimi, bulantı, bel ağrısı,
ruh hali dalgalanması, uyku sorunu + özel semptom), akıntı (isteğe bağlı), not.

**Tahmin algoritması (v1):**

1. Tamamlanmış döngüler = ardışık iki regl başlangıcı arası. 15 günden kısa veya 60 günden uzun döngüler
   "olası eksik kayıt" olarak işaretlenir ve hesaba katılmaz (kullanıcıya gösterilir).
2. Kayıtlı döngü sayısı 3'ten azsa onboarding'deki ortalama döngü ve kanama süresi kullanılır. Onboarding'de de
   yoksa mevcut döngülerin ortalaması; hiç döngü yoksa 29 gün [R22]. Kanama süresi bilinmiyorsa uydurulmaz: yalnızca
   başlangıç ve aralık gösterilir (Faz 3 kararı, 19 Ara).
3. **Döngü uzunluğu tahmini:** son en fazla 6 döngünün ağırlıklı ortalaması (yeni döngüler daha ağırlıklı).
4. **Belirsizlik:** son döngülerin standart sapması (3+ döngü); yoksa düzenli ise ±3, diğer durumlarda ±7 gün.
   Sonraki regl **en olası gün + tahmini aralık** olarak gösterilir.
5. **Düzensizlik:** son 6 döngüde en uzun − en kısa fark yaşa göre eşiği aşarsa (18–25 yaş: 9 gün, 26–41: 7 gün,
   42+: 9 gün; yaş bilinmiyorsa 8 gün) "döngülerin arasındaki fark yüksek, tahminler daha belirsiz" notu
   gösterilir [R7]. Bu bir teşhis değildir.
6. **Ovülasyon tahmini:** sonraki regl başlangıcından 12–16 gün önce (klasik 14±2 gün ve büyük veri çalışmasında ortalama
   luteal faz 12,4 gün [R9]). Aralık belirsizlikle genişler.
7. **Doğurganlık penceresi:** en erken ovülasyon tahmininden 5 gün önce → en geç ovülasyon tahmininden 1 gün sonra
   (6 günlük pencere modeli [R8] + belirsizlik).
8. **Hormonal doğum kontrolü** belirtilmişse doğurganlık penceresi ve ovülasyon gösterilmez; kanamalar
   "beklenen kanama" olarak etiketlenir.
9. **Gebelik durumu** (Profil → Sağlık bilgileri) işaretlenirse tahminler duraklatılır.
10. Her yeni kayıtta tahminler yeniden hesaplanır.

**Fazlar (X07):** regl, foliküler, doğurganlık penceresi, luteal, gecikme (tahmini aralık geçildi).
Bugün ekranında ve kadranın dış halkasında gösterilir. Faz bazlı örüntüler **yalnızca kullanıcının kendi verisinden**
üretilir (en az 3 tamamlanmış döngü); genel "bu fazda şöyle hissedersin" iddiası yapılmaz.

**Görünümler:** renkli menstrual takvim (gerçek kayıt dolu; tahmin kesikli kenar + çizgili doku; doğurganlık penceresi
noktalı kenar; ovülasyon tahmini küçük işaret; belirsiz aralık soluk uzantı), **yıllık döngü haritası** (12 satır × 31 gün),
döngü geçmişi (uzunluk çubukları), istatistikler (ortalama döngü, ortalama kanama, değişkenlik, döngü gününe göre
semptom sıklığı).

**Uyarı metni (sabit):** *"Tahminler geçmiş kayıtlarına dayanır ve kesin değildir. Doğum kontrolü veya gebelikten korunma
amacıyla kullanılmamalıdır."* Onboarding'de, döngü bilgi panelinde ve doğurganlık penceresi açıklamasında gösterilir.

**Nazik yönlendirme (teşhis değil):** son 3 döngünün 2'si 24–38 gün dışında kalırsa veya kanama 8 günü aşarsa
[R7] *"Bu örüntüyü bir sağlık uzmanıyla konuşmak isteyebilirsin"* notu gösterilir; kapatılabilir.

Kabul: 6 sabit test senaryosunda (düzenli 28, düzenli 32, düzensiz 24–35, tek döngü, eksik kayıtlı, hormonal yöntem)
tahmin, aralık ve etiketler beklenen değerlere eşit; gerçek kayıt ile tahmin ekran okuyucuda da farklı okunur.

### M10 — Ruh hali ve enerji takibi

- **Ruh hali** 1–5 (*Çok kötü, Kötü, Normal, İyi, Çok iyi*), **enerji** 1–5; her ikisi ikon + metin etiketiyle.
- İsteğe bağlı duygular (sakin, mutlu, kaygılı, gergin, üzgün, yorgun, motive…), bağlamlar (iş, spor, sosyal, aile,
  doğa, ekran, ev…) ve not. Gün içinde birden çok kayıt olabilir; günlük değer ortalamadır.
- Klinik ölçek (PHQ-9 vb.) kullanılmaz; teşhis dili yoktur.
- Uzun süre düşük ruh hali görülürse yalnızca yumuşak bir destek notu ve "zor gün modu" önerisi gösterilir.

Kabul: Bugün widget'ından iki dokunuşta kayıt; günlük ortalama ve haftalık grafik doğru.

### M11 — Kilo ve vücut ölçüleri (+ X06)

- **Ölçümler:** kilo (kg, 0,1 hassasiyet), bel, kalça, göğüs, kol, uyluk (cm), vücut yağ oranı (%, isteğe bağlı, elle).
- **Eğilim kilo (X06):** üstel hareketli ortalama (α = 0,1) — günlük dalgalanma yerine eğilim çizgisi; haftalık
  eğilim değişimi.
- **Bilgilendirici göstergeler:** BMI (WHO sınıfları [R10]) ve bel/boy oranı (<0,5 hedefi [R11]); "bilgi amaçlı, teşhis değil"
  notuyla. Boy bilinmiyorsa gösterilmez.
- **"Sayıları gizle" modu:** kilo değerleri yerine yalnızca eğilim yönü ve değişim kategorisi gösterilir.
- Kilo verme hızı, diyet veya kalori önerisi yapılmaz. Dil nötrdür ("arttı/azaldı", "iyi/kötü" yok).

Kabul: eksik günlerde eğilim enterpolasyon yapmadan son değerden sürer; gizli modda hiçbir ekranda (widget, grafik ekseni,
doktor özeti hariç) kilo sayısı görünmez.

### M12 — İlaç ve vitamin hatırlatmaları (+ X08)

- **Tanım:** ad, form (tablet, kapsül, damla, şurup, iğne, krem, diğer), doz (miktar + birim), program
  (günde belirli saatler / haftanın günleri / her N günde / döngüsel ör. 21 gün kullan–7 gün ara / gerektiğinde,
  isteğe bağlı günlük üst sınırla), başlangıç–bitiş, talimat (aç/tok vb.), renk/ikon, not.
- **Kayıtlar:** alındı (saat), atlandı (neden), ertelendi. Uyum yüzdesi (gün/hafta/ay).
- **Stok (X08):** kutudaki adet, doz başına tüketim, "X günlük kaldı" hesaplaması ve eşik uyarısı.
- **Hatırlatma:** uygulama içi (Bugün kartı, kadran işaretleri, hatırlatma kutusu). Uygulama kapalıyken bildirim **yoktur**
  ve bu modülde açıkça yazar.
- İlaç etkileşimi, doz önerisi veya tedavi yorumu yapılmaz.

Kabul: 08:00 ve 20:00 programlı ilaç için 08:00'de "alındı" işaretlenince stok azalır, kadrandaki işaret dolu olur;
20:00 geçip kayıt yoksa uygulama açıldığında "kaçırıldı mı?" sorusu gösterilir (otomatik "kaçırıldı" yazılmaz).

### M13 — Kafein takibi (+ X05)

**İçecek kütüphanesi** (varsayılan değerler kaynaklı ve düzenlenebilir; Faz 1'de birincil kaynaklarla kesinleşti [R15]).
USDA FoodData Central SR Legacy değerleri 100 g başınadır; içeceklerde 100 g ≈ 100 ml alındı ve sonuç tam mg'ye yuvarlandı.

| İçecek | Varsayılan porsiyon | Varsayılan kafein | Not |
|---|---|---|---|
| Türk kahvesi | 65 ml | 56 mg | 858 mg/L (HPLC, Türkiye'de satılan kahveler) [R15b]; telve, öğütme ve kahve miktarına göre değişir, kullanıcı düzenleyebilir |
| Filtre kahve | 240 ml | 96 mg | 40 mg/100 g (FDC 171890) [R15a] |
| Espresso (tek) | 30 ml | 64 mg | 212 mg/100 g (FDC 171891) [R15a] |
| Americano / latte / cappuccino | shot sayısına göre | 64 mg × shot | Espresso değerinden [R15a] |
| Siyah çay (ince belli bardak) | 100 ml | 20 mg | 20 mg/100 g (FDC 173227) [R15a]; Türk usulü koyu demlemede artar, kullanıcı düzenleyebilir |
| Yeşil çay | 200 ml | 24 mg | 12 mg/100 g (FDC 171917) [R15a] |
| Kola | 330 ml | 30 mg | 9 mg/100 g (FDC 174852) [R15a]; ürün etiketine göre değişir |
| Enerji içeceği | 250 ml | 75 mg | 30 mg/100 g (FDC 171870) [R15a]; ürün etiketine göre değişir |

**Hesaplar:**

- Günlük toplam; **400 mg/gün** (sağlıklı yetişkin) ve **tek seferde 200 mg** bilgisi; gebelikte **200 mg/gün** [R4].
- **Kafein eğrisi (X05):** birinci derece eliminasyon modeli, `kalan(t) = Σ doz × 0,5^((t − tᵢ)/T½)`.
  Varsayılan yarı ömür **5 saat** (bireysel aralık 1,5–9,5 saat [R13]); ayarlardan 3–7 saat seçilebilir.
  Yatma saatindeki tahmini kalan miktar gösterilir: *"Yatma saatinde tahmini ~40 mg (kişiden kişiye çok değişir)."*
- **Son kahve saati önerisi:** hedef yatma saatinden **8,8 saat önce** (≈107 mg'lık kahve için meta-analiz bulgusu [R5]);
  yatmaya yakın 100 mg'lık dozun bile uykuyu etkileyebileceği bilgisi [R4].
- Uyku ilişkisi için "son kahve saatinden sonra alınan kafein" ayrıca hesaplanır.

Kabul: 08:00 (95 mg) ve 14:00 (75 mg) kayıtlarıyla T½=5 saatte 23:00'teki tahmin ≈ 75×0,5^1,8 + 95×0,5^3 ≈ 21,5 + 11,9 ≈ 33 mg
olarak hesaplanır (birim testiyle doğrulanır).

### M14 — Egzersiz takibi

- **Kayıt:** tür (yürüyüş, koşu, bisiklet, yüzme, yoga, pilates, kuvvet, dans, HIIT, diğer), süre, yoğunluk
  (*hafif / orta / yüksek*; isteğe bağlı RPE 1–10), mesafe (isteğe bağlı), kuvvet antrenmanı işareti, not.
- **Günlük adım** elle girilebilir.
- **Haftalık hedef:** 150–300 dk orta yoğunluk veya 75–150 dk yüksek yoğunluk (1 dk yüksek ≈ 2 dk orta) ve
  haftada ≥2 gün kuvvet [R14]. Haftalık halka ve gün dağılımı.
- Kalori gösterilmez. Egzersiz kaydı su hedefine eki otomatik uygular (kapatılabilir).

Kabul: 30 dk orta + 20 dk yüksek yoğunluk = haftalık 70 dk eşdeğer olarak sayılır.

### M15 — Beslenme günlüğü (sezgisel)

- **Öğün kaydı:** tür (kahvaltı, öğle, akşam, ara öğün), saat, açıklama (serbest metin), isteğe bağlı fotoğraf
  (cihazda sıkıştırılır), öğün öncesi açlık (1–5), sonrası tokluk (1–5), etiketler (sebze/meyve, protein, tam tahıl,
  işlenmiş, tatlı, ev yemeği, dışarıda), not.
- **Kalori ve makro yok.** İçgörüler betimseldir: öğün düzeni (saatler), etiket dağılımı, açlık/tokluk örüntüsü.
- Dil yargılayıcı değildir ("sağlıksız" gibi etiketler yok).

Kabul: fotoğraf ≤1280 px uzun kenar ve JPEG olarak saklanır; depolama kullanımı Profil → Veri'de görünür.

### M16 — Kişisel günlük ve notlar

- **Günlük kaydı:** tarih, başlık (isteğe bağlı), metin, etiketler, ruh hali bağlantısı, fotoğraflar, istem
  (şükran, öğrendiğim şey, yarın için…).
- **Notlar:** tarihsiz, sabitlenebilir notlar ve basit kontrol listeleri.
- **Arama:** Türkçe'ye duyarlı tam metin arama (`İ/ı`, `ç/c`, `ş/s`… eşleşmesi) ve etiket filtresi.
- Akşam check-in'in "günün özeti" alanı o günün günlük kaydına yazılır.

Kabul: "gunluk" araması "Günlük" başlıklı kaydı bulur; "İstanbul" ve "istanbul" aynı sonucu verir.

### M17 — Hedef yönetimi

- **Hedef türleri:** metrik hedefi (bağlı metrik + hedef değer + yön + son tarih; ör. "Mart'a kadar 60 kg",
  "haftada 150 dk hareket"), alışkanlık tabanlı (bağlı alışkanlıklar + hedef tutarlılık), kilometre taşı listesi.
- İlerleme bağlı verilerden **otomatik** hesaplanır; "neden" alanı motivasyon olarak saklanır.
- Durumlar: aktif, tamamlandı, duraklatıldı, arşiv. Haftalık yansımada aktif hedefler özetlenir.

Kabul: kilo hedefi eğilim kilosundan (X06) ilerler, tek bir günlük dalgalanmadan değil.

### M18 — Pomodoro ve odaklanma (+ X13)

- **Ön ayarlar:** 25/5, 50/10, özel; 4 odaktan sonra uzun mola. Oturum bir göreve bağlanabilir.
- **Zaman damgası tabanlı sayaç:** uygulama arka plana gidip dönünce kalan süre doğru hesaplanır.
  Uygulama arka plandayken bitiş bildirimi **gelmez**; bu ekranda açıkça yazar.
- **Ekranı açık tut** seçeneği (Screen Wake Lock; iOS 18.4+ ana ekran uygulamasında çalışır [R17]).
- **Odak sesleri (X13):** Web Audio ile cihazda üretilen beyaz / pembe / kahverengi gürültü ve yağmur benzeri süzülmüş
  gürültü; dosya indirilmez, çevrimdışı çalışır. iOS kısıtı nedeniyle sesler yalnızca uygulama ön plandayken çalar.
- **İstatistik:** günlük odak dakikası, göreve göre odak, tamamlanan oturumlar.

Kabul: 25 dk oturum başlatılıp uygulama 10 dk arka planda kaldıktan sonra açılınca kalan süre 15 dk ± 1 sn gösterilir.

### M19 — İnteraktif takvim

- **Ay görünümü:** gün hücrelerinde modül noktaları (katmanlar açılıp kapatılabilir), döngü katmanı (M09 renk dili).
- **Hafta ve gün görünümü:** planlayıcıyla (M03) ortak; görevler sürüklenerek taşınır.
- **Gün ayrıntısı:** alt panelde o günün zaman çizelgesi ve özetleri; geçmiş günlere kayıt eklenebilir.
- Yıl görünümleri Analiz'dedir (yıllık döngü haritası, yıllık ısı haritası).

Kabul: geçmiş bir güne eklenen su kaydı o günün toplamına ve grafiklere yansır.

### M20 — İstatistikler ve grafikler

- Her modül ekranında ve Analiz sekmesinde **gün / hafta / ay / yıl** dönem seçici.
- Grafik türleri: çubuk (su, kafein, egzersiz), çizgi (kilo eğilimi, uyku süresi), aralık/yay (uyku saatleri),
  ısı haritası (ruh hali, alışkanlık, döngü), dağılım (ilişki ayrıntısı).
- Dokunma ile değer kartı (dokunmatik dostu ipucu); ekran okuyucu için veri tablosu alternatifi.
- Analiz motoru ve ilişkiler için bkz. §8.

### M21 — Kişiselleştirilmiş öneri motoru (+ X14)

Bkz. §9.

### M22 — Bildirim yönetimi

Bkz. §10.

### M23 — Veri yedekleme ve geri yükleme

Bkz. §12.

### X09 — Doktor görüşmesi özeti

- Tarih aralığı ve bölüm seçimi: döngü geçmişi ve semptomlar, ilaç uyumu, kilo eğilimi, uyku özeti, ruh hali özeti.
- Cihazda yazdırılabilir bir sayfa üretilir; iOS yazdır/paylaş ile PDF'e dönüştürülür. Hiçbir veri sunucuya gitmez.
- Sayfada üretim tarihi ve "kişisel kayıtlardan üretilmiştir, tıbbi belge değildir" notu bulunur.

### X12 — Yıllık ısı haritası

Ruh hali, döngü ve alışkanlık tutarlılığı için 12 × 31 hücreli yıllık görünüm. Renk + desen kullanılır; hücreye dokununca
gün özeti açılır. Ekran okuyucuda ay bazlı özet okunur.

## 8. Analiz motoru (M20)

### 8.1 Günlük metrik serileri

Her modül, gün anahtarına (`dayKey`) göre günlük seriler üretir. Örnekler:

| Metrik | Kaynak | Açıklama |
|---|---|---|
| `sleep.durationMin` | M08 | Uyanılan güne atanan gece uykusu süresi |
| `sleep.quality` | M08 | 1–5 |
| `mood.avg`, `energy.avg` | M10 | Günlük ortalama |
| `water.totalMl`, `water.goalPct` | M07 | |
| `caffeine.totalMg`, `caffeine.lateMg` | M13 | Son kahve saatinden sonra alınan |
| `exercise.minutes`, `exercise.equivMin` | M14 | Orta yoğunluk eşdeğeri |
| `habits.completionRate` | M06 | O gün planlanan alışkanlıklar içinde |
| `tasks.completed`, `focus.minutes` | M04, M18 | Üretkenlik göstergeleri |
| `body.trendWeight` | M11 | Eğilim kilo |
| `cycle.phase`, `cycle.day`, `cycle.symptoms` | M09 | |

### 8.2 Önceden tanımlı ilişkiler (yalnızca bunlar test edilir)

| Kod | İlişki | Eşleştirme | Yöntem | Minimum veri |
|---|---|---|---|---|
| H1 | Uyku ↔ ruh hali | Gece uykusu (uyanış günü D) ↔ D günü ruh hali | Spearman ρ + grup farkı | 14 eşleşmiş gün |
| H2 | Kafein ↔ uyku | D günü kafein (toplam ve geç) ↔ D→D+1 gecesi uyku | Spearman ρ + grup farkı | 14 eşleşmiş gün |
| H3 | Su ↔ enerji | D günü su ↔ D günü enerji | Spearman ρ | 14 eşleşmiş gün |
| H4 | Döngü ↔ semptomlar | Faz ↔ semptom sıklığı, ruh hali, enerji | Faz grupları karşılaştırması | 3 tamamlanmış döngü, her fazda ≥2 kayıt |
| H5 | Egzersiz ↔ ruh hali | Egzersizli / egzersizsiz günler (aynı gün ve ertesi gün) | Grup farkı | Her grupta ≥7 gün |
| H6 | Alışkanlıklar ↔ üretkenlik | Alışkanlık tamamlama oranı ↔ tamamlanan görev + odak dakikası | Spearman ρ | 14 eşleşmiş gün |
| H7 | Kilo değişimi ↔ aktivite | Haftalık egzersiz dakikası ↔ haftalık eğilim kilo değişimi | Spearman ρ | 8 hafta |
| H8 | Haftanın günleri | Her metrik için gün ortalaması ↔ genel ortalama | Gün grupları farkı | Her günden ≥4 örnek (≥28 gün) |

### 8.3 İstatistiksel kurallar

- **Yeterli veri yoksa sonuç üretilmez;** ilerleme gösterilir: *"Bu ilişki için 9/14 gün veri var."*
- Etki büyüklüğü ve örneklem sayısı her zaman gösterilir: *"Uykun 7 saatin üzerinde olduğu 18 günde ruh hali ortalaman,
  diğer 12 güne göre 0,6 puan daha yüksek."*
- p değerleri permütasyon testiyle hesaplanır; aynı anda test edilen ilişkiler için **Benjamini–Hochberg** düzeltmesi
  uygulanır [R18].
- Sınıflar: *Henüz yeterli veri yok* → *Olası örüntü* (|ρ| ≥ 0,3 ve q < 0,10) → *Belirgin örüntü* (|ρ| ≥ 0,5 ve q < 0,05).
  Eşikler [ARCHITECTURE.md](ARCHITECTURE.md)'de tek yerde tanımlanır.
- Dil her zaman ilişki dilidir: *"birlikte görülüyor", "eşlik ediyor"*. **"Neden oluyor", "sağlıyor", "yol açıyor"
  kullanılmaz.** Her bulgunun altında sabit not: *"İlişki, neden-sonuç anlamına gelmez."*
- Hesaplar arka plan iş parçacığında (Web Worker) yapılır; sonuçlar önbelleğe alınır.

## 9. Öneri motoru (M21, X14)

- **Kural tabanlı, cihazda.** Ücretli veya uzak yapay zekâ yoktur.
- Her kural: kimlik, bağlı modüller, tetik koşulu, minimum veri, bekleme süresi (aynı öneri tekrar ne zaman çıkabilir),
  öncelik, kategori (*bilgi / hatırlatma / kutlama / destek*), metin anahtarı, açıklama, kaynak.
- **Örnek kurallar:**
  - Saat 15:00 ve su hedefinin %40'ının altındaysa nazik hatırlatma.
  - H2 "olası" veya "belirgin" ise: *"Geç saatte kafein aldığın gecelerde uykun ortalama 38 dk daha kısa (n=21)."*
  - Döngünün belirli fazında kendi verisinde enerji düşükse: *"Bu fazda enerjin genelde daha düşük; planını hafif
    tutmak isteyebilirsin."*
  - 3 gece üst üste uyku < 6 saat: destekleyici not + zor gün modu önerisi.
  - Yedek 7 günden eskiyse yedek hatırlatması.
- **Güvenlik:** teşhis, tedavi, ilaç veya doz önerisi yoktur. Ciddi belirti tanımlanmaz; acil durum için yalnızca
  "acil bir durumda 112'yi ara" bilgisi Kaynaklar sayfasında bulunur.
- **"Bu öneri neden?" paneli (X14):** kuralın açıklaması, kullanılan veri dönemi ve sayısı, kaynak bağlantısı.
- **Kullanıcı kontrolü:** kapat, ertele, "bunu bir daha gösterme", kategori bazında kapatma.

Kabul: bir öneri kapatılınca bekleme süresi dolmadan tekrar görünmez; "bir daha gösterme" kalıcıdır ve yedekle taşınır.

## 10. Bildirimler (M22)

| Konu | MVP ve 1.0 davranışı |
|---|---|
| Teslim | **Yalnızca uygulama içi:** Bugün ekranında kart, kadran işaretleri, hatırlatma kutusu, uygulama açıkken üst bant |
| Uygulama kapalıyken | **Bildirim yok.** Bu durum onboarding'de, Profil → Hatırlatmalar'da ve ilaç/Pomodoro ekranlarında açıkça yazar |
| Kaçırılanlar | Uygulama açılınca zamanı geçmiş hatırlatmalar "kaçırılanlar" listesinde gösterilir; otomatik "yapılmadı" yazılmaz |
| Kategoriler | İlaç, su, rutin, alışkanlık, görev, check-in, yedek, öneriler — her biri açılıp kapatılabilir |
| Sessiz saatler | Varsayılan uyku penceresi; bu aralıkta üst bant gösterilmez |
| Gizlilik | "İçeriği gizle" varsayılan **açık**: metinler genel ("Bir hatırlatman var") |
| Web Push (sonrası) | Mimari hazır tutulur: harici ücretsiz sunucu (ör. Cloudflare Workers) yalnızca bildirim aboneliğini ve hatırlatma saatlerini bilir; metin genel olur. iOS 16.4+ ana ekran uygulamasında çalışır, iOS 18.4+ Declarative Web Push desteklenir [R19][R20] |

## 11. Gizlilik ve güvenlik

- Sağlık verileri hassas kişisel verilerdir. Tüm veriler **cihazda IndexedDB**'de durur; sunucuya gönderilmez.
- Uygulama çalışırken ağ isteği yapmaz (uygulama güncellemesi hariç; aynı kaynak). Üçüncü taraf betik, yazı tipi CDN'i,
  analitik, telemetri yoktur. İçerik Güvenlik Politikası (CSP) uygulanır.
- Kalıcı depolama istenir (`navigator.storage.persist()`); iOS'ta garanti olmadığından [R16] düzenli şifreli yedek
  hatırlatılır ve "son yedek X gün önce" göstergesi bulunur.
- Hata kayıtları yalnızca cihazda tutulur (son 200 kayıt) ve kullanıcı isterse görüntüler/siler.
- Uygulama kilidi yoktur (kullanıcı kararı); bildirim içerikleri varsayılan olarak gizlidir.

## 12. Yedekleme, geri yükleme ve silme (M23)

| İşlev | Gereksinim |
|---|---|
| Şifreli yedek | Kullanıcının belirlediği parola; PBKDF2-HMAC-SHA256 **600.000** yineleme [R21], AES-GCM 256 bit; veri önce sıkıştırılır |
| Dışa aktarma | iOS paylaşım sayfası (Dosyalara Kaydet → iCloud Drive, AirDrop…); desteklenmeyen tarayıcıda dosya indirme |
| Geri yükleme | Dosya seç → parola → önizleme (tarih, kayıt sayıları) → **tümünü değiştir** onayı. Eski sürüm yedekler göç ettirilir |
| Parola | Saklanmaz. Unutulursa yedek açılamaz; bu açıkça ve parola belirlenirken yazar |
| Hatırlatma | Varsayılan 7 günde bir; ayarlanabilir |
| Tüm verileri sil | Çift onay (`SİL` yazarak); veritabanı, önbellekteki kullanıcı verileri ve yerel ayarlar silinir; uygulama kurulu kalır |
| Modül verisini sil | Profil → Modüller'den yalnızca bir modülün verisi silinebilir |
| Şifresiz dışa aktarma | 1.0'da: modül bazında JSON/CSV, açık uyarıyla |

Kabul: yedek → tüm verileri sil → geri yükle döngüsünden sonra tüm tablolar kayıt sayısı ve içerik olarak aynıdır
(otomatik testle).

## 13. Fonksiyonel olmayan gereksinimler

| Alan | Gereksinim |
|---|---|
| Çevrimdışı | Kurulumdan sonra tüm işlevler internetsiz çalışır |
| Performans | Önbellekten açılış < 1 sn ilk çizim; ilk sayfa JS ≤ 250 KB (gzip); kayıt eylemi < 100 ms tepki; 60 fps kaydırma hedefi |
| Kod bölme | Her modül ve grafik kütüphanesi ayrı parçada; kapalı modülün kodu indirilip çalıştırılmaz |
| Erişilebilirlik | WCAG 2.2 AA; VoiceOver etiketleri; ≥44×44 pt dokunma alanı; azaltılmış hareket; iOS metin boyutu desteği; renk tek bilgi taşıyıcısı değildir |
| Uyumluluk | iOS 26 test hedefi; iOS 16.4+ temel işlev; güncel Chrome/Edge/Firefox/Safari masaüstü ve Android Chrome |
| Güvenilirlik | Veritabanı işlemleri atomik; modül bazında hata sınırı (bir modül çökerse diğerleri çalışır) |
| Veri bütünlüğü | Şema sürümlemesi ve test edilmiş göçler; kayıtlar yumuşak silinir (geri alma ve ileride senkronizasyon için) |
| Uluslararasılaştırma | Kodda düz metin yok; tüm metinler çeviri anahtarıyla; mantıksal CSS özellikleri |
| Güncelleme | Yeni sürüm hazır olunca nazik "Yenile" bildirimi; kullanıcı veri girerken sayfa kendiliğinden yenilenmez |

## 14. Dil ve metin kuralları

- Hitap **"sen"**; samimi, kısa, etken çatı. Cümle düzeni büyük harf (yalnızca ilk harf büyük).
- Suçlama yok: "Seriyi kaybettin" yerine "Yeniden başlamak için iyi bir gün."
- Boş durumlar yön verir: "Henüz su kaydın yok. İlk bardağını eklemek için dokun."
- Hatalar ne olduğunu ve nasıl düzeltileceğini söyler; özür dilemez, belirsiz değildir.
- Sağlık metinleri: teşhis/tedavi dili yok; kaynaklı sayılar "yaklaşık", "tahmini" ile; ilişki dili (§8.3).
- Sayı ve tarih: `Intl` + `date-fns` Türkçe yerel ayarı; `17 Aralık Çarşamba`, `14:30`, `1.250 ml`, `1,2 L`.

## 15. Başarı ölçütleri (kişisel kullanım)

| Ölçüt | Hedef |
|---|---|
| Sık kayıt süresi | Su/kahve/ruh hali/ilaç ≤ 2 dokunuş, ≤ 3 sn |
| Sabah check-in süresi | ≤ 30 sn |
| Günlük kullanım | İlk 4 haftada haftada ≥5 gün kayıt |
| Veri güvencesi | Son yedek ≤ 7 gün (çoğu zaman) |
| Güvenilirlik | Veri kaybı olayı: 0 |

## 16. Riskler ve açık konular

| Risk | Etki | Önlem |
|---|---|---|
| iOS depolama silinmesi | Veri kaybı | Kalıcılık isteği, yedek hatırlatması, kolay şifreli yedek |
| Kapsamın büyüklüğü | Gecikme, kalite düşüşü | Fazlara bölme, modül sözleşmesi, her faz sonunda doğrulama kapısı |
| Uygulama kapalıyken bildirim yok | İlaç hatırlatmaları kaçabilir | Açıkça belirtme, kaçırılanlar listesi, Web Push yol haritada |
| Pastel palette kontrast | Okunurluk | Pastel = yüzey, mürekkep = metin kuralı; ölçülmüş token'lar |
| Sahte korelasyon | Yanıltıcı öneriler | Önceden tanımlı ilişkiler, minimum veri, düzeltme, ilişki dili |
| `@dnd-kit/react` 1.0 öncesi | API değişimi | Sürüm sabitleme ve kendi sarmalayıcı bileşenimiz |
| Safari'ye özel özellikler (`ui-rounded`, `-apple-system-body`, `switch`) | Diğer platformlarda farklı görünüm | Gömülü yedek yazı tipleri, Faz 0'da cihaz doğrulaması |

## 17. Kaynaklar

| Kod | Kaynak | Kullanım |
|---|---|---|
| R1 | EFSA NDA Panel (2010). *Scientific Opinion on Dietary Reference Values for water.* EFSA Journal 8(3):1459 | Su hedefi, gebelik/emzirme ekleri |
| R2 | Institute of Medicine / NASEM (2004/2005). *Dietary Reference Intakes for Water, Potassium, Sodium, Chloride, and Sulfate* | Karşılaştırma |
| R3 | Sawka MN ve ark. (2007). ACSM Position Stand: Exercise and Fluid Replacement. *Med Sci Sports Exerc* 39(2):377–390 | Egzersiz eki (0,4–0,8 L/saat başlangıç) |
| R4 | EFSA NDA Panel (2015). *Scientific Opinion on the safety of caffeine.* EFSA Journal 13(5):4102 | 400 mg/gün, 200 mg tek doz, gebelikte 200 mg/gün, yatmaya yakın 100 mg |
| R5 | Gardiner C ve ark. (2023). The effect of caffeine on subsequent sleep: A systematic review and meta-analysis. *Sleep Med Rev* 69:101764 | Son kahve saati (8,8 saat) |
| R6 | Watson NF ve ark. (2015). Recommended Amount of Sleep for a Healthy Adult (AASM/SRS). *Sleep* 38(6):843–844 | ≥7 saat |
| R7 | Munro MG ve ark. (2018). FIGO AUB System 1 & 2, 2018 revisions. *Int J Gynaecol Obstet* 143:393–408 | Normal döngü 24–38 gün, kanama ≤8 gün, düzenlilik eşiği |
| R8 | Wilcox AJ, Weinberg CR, Baird DD (1995). Timing of sexual intercourse in relation to ovulation. *N Engl J Med* 333:1517–1521 | 6 günlük doğurganlık penceresi |
| R9 | Bull JR ve ark. (2019). Real-world menstrual cycle characteristics of more than 600,000 menstrual cycles. *npj Digit Med* 2:83 | Luteal faz 12,4 gün (7–17), döngü değişkenliği |
| R10 | WHO. Body mass index (BMI) sınıflandırması | BMI |
| R11 | NICE (2022). *Obesity: identification, assessment and management* (CG189 güncellemesi) | Bel/boy oranı < 0,5 |
| R12 | Wittmann M ve ark. (2006). Social jetlag. *Chronobiol Int* 23(1–2):497–509 | Sosyal jetlag |
| R13 | Institute of Medicine (2001). *Caffeine for the Sustainment of Mental Task Performance* (NBK223808) | Yarı ömür ≈5 saat (1,5–9,5) |
| R14 | Bull FC ve ark. (2020). WHO 2020 guidelines on physical activity and sedentary behaviour. *Br J Sports Med* 54:1451–1462 | Haftalık egzersiz hedefi |
| R15a | USDA ARS FoodData Central, SR Legacy (FDC 171890, 171891, 173227, 171917, 174852, 171870; API ile erişim 18.12.2026) | İçecek kütüphanesi: filtre kahve, espresso, çay, kola, enerji içeceği |
| R15b | Hancı M, Bayram S, Karahan S, Kaya E, Bakırcı S (2013). Türk kahvesi ve Türkiye'de satılan bazı içeceklerdeki kafein miktarları. *Düzce Tıp Fakültesi Dergisi* 15(3):34–38 | Türk kahvesi 858 mg/L |
| R16 | WebKit — "Add to Home Screen apps don't share storage with Safari" (bug 181849); "Updates to Storage Policy" (webkit.org) | Kurulum kapısı, kalıcılık |
| R17 | WebKit bug 254545 — Wake Lock ana ekran uygulamalarında (iOS 18.4'te düzeltildi) | Pomodoro ekranı açık tutma |
| R18 | Benjamini Y, Hochberg Y (1995). Controlling the false discovery rate. *J R Stat Soc B* 57(1):289–300 | Çoklu test düzeltmesi |
| R19 | WebKit (2023). *Web Push for Web Apps on iOS and iPadOS* | Web Push planı |
| R20 | WebKit (2025). *Meet Declarative Web Push* | Web Push planı |
| R21 | OWASP Password Storage Cheat Sheet | PBKDF2 yineleme sayısı |
| R22 | Fehring RJ, Schneider M, Raviele K (2006). Variability in the phases of the menstrual cycle. *J Obstet Gynecol Neonatal Nurs* 35(3):376–384 (ortalama döngü 28,9 gün, SD 3,4; doğrulama 19.12.2026) | Hiç kayıt ve onboarding bilgisi yokken döngü uzunluğu varsayılanı (29 gün) |

> Kaynaklar uygulama içinde Profil → Kaynaklar sayfasında listelenir; her hesaplama ekranı ilgili kaynağa bağlanır.
