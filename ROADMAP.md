# Beyz Routine&Care — Yol Haritası

| | |
|---|---|
| Tarih | 19 Aralık 2026 |
| Durum | Faz 0 ✅ (v0.1.0) · Faz 1 ve Faz 2: geliştirme bitti, iPhone kontrolü bekleniyor · **Faz 3: geliştirme bitti, iPhone kontrolü bekleniyor** (19 Ara) |
| Ayrıntılı görevler | [TASKS.md](TASKS.md) |

---

## 1. İlkeler

1. **Tek seferde tek faz.** Bir faz, faz kapısı (§5) geçilip kullanıcı onay verene kadar kapanmaz.
2. **Her faz çalışan bir sürümdür.** Faz sonunda uygulama GitHub Pages'te yayında ve iPhone'da kullanılabilir.
3. **Önce temel, sonra derinlik.** MVP dört grubu temel derinlikte kapsar; gelişmiş analiz ve cila sonraki fazlardadır.
4. **Regresyon yok.** Her faz kapısında önceki fazların kısa duman testi tekrar edilir.
5. **Kapsam değişikliği** önce PRD'ye, sonra bu dosyaya ve TASKS.md'ye yazılır.

## 2. Faz özeti

| Faz | Sürüm | Ad | Ana içerik | Durum |
|---|---|---|---|---|
| — | — | Hazırlık | Geliştirme ortamı, skill/MCP kurulumu, Vite + PWA iskeleti, planlama dokümanları | ✅ Tamamlandı |
| 0 | v0.1.0 | Temel | Repo + otomatik yayın, tasarım token'ları, kabuk ve sekmeler, veritabanı v1, modül sistemi, i18n, kurulum kapısı, şifreli yedek iskeleti, test altyapısı, cihaz doğrulamaları | ✅ Tamamlandı (18 Ara) |
| 1 | v0.2.0 | Günlük döngü | Onboarding, Bugün + Ritim Kadranı + widget'lar, Hızlı Ekle (doğal dil), zaman çizelgesi, check-in, su, uyku, ruh hali/enerji, kafein, uygulama içi hatırlatma motoru, temel grafikler | 🔶 Geliştirme bitti; iPhone günü bekleniyor |
| 2 | v0.3.0 | Planlama | Görevler (+ tekrar), rutinler, alışkanlıklar (+ esnek seri, zor gün), planlayıcı (gün/hafta), takvim | 🔶 Geliştirme bitti; iPhone kontrolü bekleniyor |
| 3 | v0.4.0 | Döngü | Menstrual döngü kayıtları, tahminler ve belirsizlik, döngü takvimi, yıllık harita, faz farkındalığı | 🔶 Geliştirme bitti; iPhone kontrolü bekleniyor |
| 4 | **v0.5.0 — MVP** | Bakım ve beden | İlaç/vitamin (+ stok), kilo ve ölçüler (+ eğilim), egzersiz, sezgisel beslenme | ⬜ |
| 5 | v0.6.0 | Yansıma ve odak | Günlük ve notlar, hedefler, Pomodoro + odak sesleri, haftalık yansıma | ⬜ |
| 6 | v0.7.0 | Analiz ve öneri | Tam istatistikler, ilişki analizi (H1–H8), yıllık ısı haritaları, öneri motoru + "neden?", doktor özeti | ⬜ |
| 7 | **v1.0.0** | Bildirim ve cila | Bildirim yönetimi, tam yedekleme seçenekleri, erişilebilirlik ve performans denetimi, Web Push araştırması, son cihaz testleri | ⬜ |

## 3. Fazların ayrıntısı

### Faz 0 — Temel (v0.1.0)

**Hedef:** Henüz özelliği olmayan ama kurulabilen, internetsiz açılan, tasarım sistemi ve veri altyapısı hazır bir uygulama.

**Kapsam**
- Git + GitHub reposu (`beyz-routine-care`), GitHub Actions ile otomatik test ve yayın.
- Çekirdek bağımlılıklar (Tailwind, Dexie, Zustand, React Router, i18next, Motion, Lucide, date-fns, test araçları).
- Tasarım token'ları (açık/koyu/sistem tema — 2.1'de tek açık temaya indi), yazı tipi yığınları, dinamik metin ölçeği, temel bileşenler.
- Uygulama kabuğu: 5 sekme, büyük başlık, sekme çubuğu + Hızlı Ekle düğmesi, alt panel sistemi, sayfa geçişleri.
- Veritabanı şema v1 (tüm tablolar), zaman yardımcıları, modül kayıt defteri, i18n altyapısı.
- PWA: manifest adları, güncelleme istemi, kurulum kapısı, kalıcı depolama, CSP.
- Şifreli yedek al / geri yükle / tümünü sil (gerçek veri gelmeden önce güvence hazır olsun diye).
- Cihaz doğrulamaları (Safari'ye özel özellikler).

**Bitiş kriterleri**
- [x] GitHub Pages adresi açılıyor; iPhone'da ana ekrana eklenip standalone açılıyor; uçak modunda açılıyor.
- [x] 5 sekme ve Profil alt sayfaları gezilebiliyor; açık/koyu tema ve azaltılmış hareket çalışıyor. *(Playwright, 18 Ara)*
- [x] Test verisiyle yedek al → tümünü sil → geri yükle döngüsü hem otomatik testte hem iPhone'da başarılı.
- [x] CI'da lint, typecheck, test, build yeşil.
- [x] Cihaz doğrulama sonuçları TASKS.md'ye yazıldı; olumsuz sonuçlar için alternatif karar alındı.

**Skill / MCP:** `frontend-design` (token'lar, kabuk), `ui-ux-pro-max` (UX kuralları), `vercel-react-best-practices`
(bileşenler), Context7 (Tailwind v4, Dexie, React Router 8, vite-plugin-pwa kurulumu), Playwright MCP (duman testi).

### Faz 1 — Günlük döngü (v0.2.0)

**Hedef:** Bir günü baştan sona uygulamayla yaşamak: sabah check-in, gün içi hızlı kayıtlar, akşam check-in.

**Kapsam:** M01 onboarding, M02 Bugün (Ritim Kadranı: uyku, kafein, su katmanları; widget ızgarası ve düzenleme;
öne çıkan kart), X02 Hızlı Ekle v1, X03 zaman çizelgesi, X01 check-in, M07 su, M08 uyku, M10 ruh hali/enerji,
M13 kafein + X05, M22 hatırlatma motoru (su, check-in), M20 temel grafikler, Profil düzenleme ve Kaynaklar sayfası.

**Bitiş kriterleri**
- [ ] PRD kabul maddeleri: M01, M02, M07, M08, M10, M13, X01, X02, X03, X05. *(otomatik testler ve Playwright ✅;
  dokunmatik sürükleme, kaydırarak silme ve ana ekran onboarding'i iPhone'da doğrulanacak)*
- [x] Doğal dil test seti (≥40 cümle) yeşil. *(41 test, 45+ cümle)*
- [x] İlk sayfa JS ≤ 250 KB gzip; Recharts ve dnd-kit ayrı parçalarda. *(229,9 KB; `check:bundle`)*
- [ ] iPhone'da bir günlük gerçek kullanım; bulgular TASKS.md'de.

### Faz 2 — Planlama (v0.3.0)

**Kapsam:** M04 görevler (tekrar kuralları, alt görevler, listeler, kaydırma eylemleri), M05 rutinler (adım eylemleri,
çalıştırma modu), M06 alışkanlıklar + X10, M03 planlayıcı (gün ızgarası, zamanlanmamış görev tepsisi, hafta görünümü,
sürükle-bırak), M19 takvim (ay/hafta/gün, katmanlar, gün ayrıntısı), kadran görev/rutin işaretleri, hatırlatma
sağlayıcıları, doğal dilde tarihli görevler.

**Bitiş kriterleri**
- [ ] PRD kabul maddeleri: M03, M04, M05, M06, M19, X10. *(otomatik testler ve Playwright ✅: 14:00'e bırakma, gece yarısı
  bölme, "ayın 31'i", tekrarlı görev geçmişi, bağlı rutin adımı tek kayıt + geri alma, haftada 3 kez, zor gün serisi,
  geçmiş güne su kaydı; dokunmatik kaydırma ve sürükleme iPhone'da)*
- [x] Tekrar kuralı uç durum testleri (ay sonu, artık yıl, tamamlandıktan sonra, döngüsel). *(14 test)*
- [ ] Sürükle-bırak iPhone'da kaydırmayla çakışmıyor.

### Faz 3 — Döngü (v0.4.0)

**Kapsam:** M09 kayıtlar ve tahmin algoritması, X07 faz farkındalığı, onboarding döngü adımı, takvim döngü katmanı,
kadran döngü bandı, yıllık döngü haritası, döngü istatistikleri, sabit uyarı metinleri, nazik yönlendirme kuralı.

**Bitiş kriterleri**
- [x] PRD M09'daki 6 tahmin senaryosu yeşil. *(elle hesaplanmış beklenen değerlerle, `modules/cycle/domain/cycle.test.ts`)*
- [ ] Gerçek kayıt ile tahmin pembe zeminde ve VoiceOver'da ayrışıyor. *(görsel ✅ dolu/kesikli/noktalı/taralı + etiketler;
  VoiceOver iPhone'da)*
- [x] Hormonal yöntem ve gebelik durumu davranışları doğru. *(testler: pencere/ovülasyon/evre yok, "beklenen kanama"; gebelikte
  duraklama)*

### Faz 4 — Bakım ve beden (v0.5.0 — MVP)

**Kapsam:** M12 ilaç/vitamin (programlar, uyum, X08 stok, kadran işaretleri, kaçırılanlar akışı), M11 kilo ve ölçüler
(X06 eğilim, sayıları gizle, BMI ve bel/boy bilgisi), M14 egzersiz (haftalık hedef, su hedefi eki), M15 sezgisel
beslenme (fotoğraf sıkıştırma, depolama göstergesi), yedekte "fotoğrafları dahil et" seçeneği.

**Bitiş kriterleri**
- [ ] PRD kabul maddeleri: M11, M12, M14, M15.
- [ ] Faz 1–3 tam regresyon duman testi.
- [ ] **MVP kabulü:** iPhone'da 1 haftalık gerçek kullanım; kritik hata yok; yedek döngüsü gerçek veriyle başarılı.

### Faz 5 — Yansıma ve odak (v0.6.0)

**Kapsam:** M16 günlük ve notlar (Türkçe arama, fotoğraflar, istemler), akşam check-in → günlük bağlantısı,
M17 hedefler (otomatik ilerleme), M18 Pomodoro (zaman damgalı sayaç, Wake Lock, göreve bağlama) + X13 odak sesleri,
X11 haftalık yansıma.

**Bitiş kriterleri**
- [ ] PRD kabul maddeleri: M16, M17, M18, X11, X13.
- [ ] Pomodoro arka plan/ön plan doğruluğu iPhone'da test edildi.

### Faz 6 — Analiz ve öneri (v0.7.0)

**Kapsam:** M20 tam (her modülde gün/hafta/ay/yıl), analiz worker'ı ve H1–H8, istatistik kütüphanesi (Spearman,
permütasyon, Benjamini–Hochberg), X12 yıllık ısı haritaları, M21 öneri motoru + X14 "neden?" paneli, X09 doktor özeti,
X04 saate göre dashboard düzenleri (isteğe bağlı).

**Bitiş kriterleri**
- [ ] İstatistik fonksiyonları referans değerlerle doğrulandı.
- [ ] Yetersiz veri durumunda hiçbir ilişki gösterilmiyor; metinlerde neden-sonuç dili yok (otomatik tarama testi).
- [ ] Worker iPhone'da IndexedDB'ye erişebiliyor.

### Faz 7 — Bildirim ve cila (v1.0.0)

**Kapsam:** M22 bildirim yönetimi (kategoriler, sessiz saatler, içeriği gizle, kaçırılanlar), M23 tamamlama
(yedek hatırlatması, şifresiz JSON/CSV dışa aktarma, geri yükleme önizlemesi), `web-design-guidelines` ile tam
erişilebilirlik ve arayüz denetimi, performans denetimi, Web Push için tasarım notu ve (kullanıcı onaylarsa) prototip,
son cihaz testleri, dokümanların son hali.

**Bitiş kriterleri**
- [ ] Erişilebilirlik kontrol listesinin tamamı ([DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) §12).
- [ ] Performans bütçeleri karşılandı.
- [ ] 2 haftalık gerçek kullanım sonrası kritik/yüksek öncelikli hata yok.

## 4. 1.0 sonrası birikmiş işler

| İş | Not |
|---|---|
| Web Push (uygulama kapalıyken bildirim) | Cloudflare Workers ücretsiz katman; yalnızca saat + genel metin ([ARCHITECTURE.md](ARCHITECTURE.md) §24) |
| İngilizce (çoklu dil) | i18n altyapısı hazır; çeviri ve biçim testleri |
| Apple Health dışa aktarım dosyasını içe aktarma | Büyük XML; worker'da akışla ayrıştırma |
| Ana ekran rozeti, .ics takvim köprüsü | Kullanıcı şimdilik kapsam dışı bıraktı |
| Face ID ile uygulama kilidi (WebAuthn) | Kullanıcı şimdilik istemedi |
| Uçtan uca şifreli senkronizasyon | Şema hazır (`rev`, `updatedAt`, yumuşak silme); sunucu gerekir |
| Gebelik modu, bazal vücut sıcaklığı, ovülasyon testi kaydı | Döngü modülü genişlemesi |
| Diğer uygulamalardan CSV içe aktarma | Daylio vb. |

## 5. Faz kapısı (her faz sonunda)

1. Fazın tüm görevleri TASKS.md'de tamamlandı veya gerekçesiyle ertelendi.
2. `npm run lint`, `npm run typecheck`, `npm test -- --run`, `npm run build` yeşil (yerelde ve CI'da).
3. **Playwright MCP duman testi:** fazın akış listesi, iPhone 15 + WebKit 393×659, ekran görüntüleri (tek tema, 2.1),
   konsol hatası 0.
4. Önceki fazların kısa regresyon listesi geçti.
5. **Gerçek iPhone kontrol listesi** kullanıcıyla geçti (standalone, çevrimdışı, faz akışları).
6. Parça boyutları performans bütçesi içinde.
7. Hızlı erişilebilirlik kontrolü: VoiceOver ile 3 akış, yeni renk çiftleri ölçüldü.
8. TASKS.md ilerleme günlüğü ve bu dosyadaki durum güncellendi.
9. Sürüm etiketi (`vX.Y.0`) ve GitHub Pages dağıtımı.
10. **Kullanıcı onayı** → sonraki faz.

## 6. Sürümleme

- Anlamsal sürümleme: her faz bir alt sürüm (`0.N.0`), faz içi düzeltmeler yama (`0.N.x`).
- MVP = `0.5.0`, ilk tam sürüm = `1.0.0`.
- Veritabanı şema sürümü uygulama sürümünden bağımsızdır ([DATABASE.md](DATABASE.md) §6).
