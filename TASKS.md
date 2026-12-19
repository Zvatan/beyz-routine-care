# Beyz Routine&Care — Görevler ve İlerleme

| | |
|---|---|
| Güncelleme | 19 Aralık 2026 |
| Aktif faz | **Faz 3 — Döngü**: geliştirme bitti (F3-01…F3-09), kapının otomatik bölümü yeşil; iPhone kontrolü bekleniyor. Faz 1 ve Faz 2'nin iPhone kontrolleri de bekliyor (kullanıcı 19 Ara "3. faza geç" dedi). Faz 0 ✅ v0.1.0 |
| MVP ilerlemesi | Hazırlık ✅ · Faz 0 ✅ · Faz 1 🔶 · Faz 2 🔶 · Faz 3 🔶 · Faz 4 ⬜ |

**Durum işaretleri:** `[ ]` yapılacak · `[~]` sürüyor · `[x]` tamamlandı · `[-]` ertelendi (gerekçe yazılır)

> Kural: Bir görev bitince burada işaretlenir. Faz, [ROADMAP.md](ROADMAP.md) §5'teki faz kapısı geçilip kullanıcı onay
> verene kadar kapanmaz. Sonraki fazın görevleri, o faz başlarken ayrıntılandırılır.

---

## Kullanıcıdan beklenenler (Faz 0'dan önce)

- [ ] Claude Code'u bu klasörde yeniden başlat; `playwright` ve `context7` MCP sunucularını onayla.
- [ ] `/mcp` → context7 → OAuth girişi.
- [x] GitHub hesabı: `gh` kuruldu, `Zvatan` hesabıyla oturum açıldı (`repo` + `workflow` izinleri).
- [ ] Cihaz testleri için iPhone (iOS 26) erişimi.

## Hazırlık — tamamlandı

- [x] Git for Windows kuruldu (winget).
- [x] Skill'ler (proje kapsamı): frontend-design, vercel-react-best-practices, web-design-guidelines, context7-mcp.
- [x] ui-ux-pro-max eklentisi (proje kapsamı).
- [x] MCP: Playwright (iPhone 15 + WebKit, headless, izole) ve Context7 (`.mcp.json`) yapılandırıldı.
- [x] Vite 8 + React 19 + TypeScript iskeleti, vite-plugin-pwa ve ikon üretici; GitHub Pages `BASE_PATH` derlemesi doğrulandı.
- [x] Windows `&` yol sorunu için yerel `.npmrc` geçici çözümü.
- [x] Ürün planlaması: gereksinimler soru-cevapla kesinleşti.
- [x] Dokümanlar: CLAUDE.md, PRD.md, DESIGN_SYSTEM.md, ARCHITECTURE.md, DATABASE.md, ROADMAP.md, TASKS.md.

---

## Faz 0 — Temel (v0.1.0)

**Depo ve dağıtım**
- [x] F0-01 Git deposunu başlat; `.gitignore` kontrolü (`dist`, `.npmrc`, `.claude/settings.local.json`, `.playwright-mcp`); ilk commit.
- [x] F0-02 GitHub'da public `beyz-routine-care` reposu; remote + push (kullanıcı onayıyla). → https://github.com/Zvatan/beyz-routine-care
- [x] F0-03 `.github/workflows/deploy.yml`: Node 24, `npm ci`, lint, typecheck, test, `BASE_PATH=/beyz-routine-care/` build, Pages dağıtımı; Pages kaynağı "GitHub Actions". Eylem sürümleri güncel ana sürümlerle. *(Dosya yazıldı: checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5; ilk çalıştırma yeşil: build 35 sn, deploy 21 sn. Yayın: https://zvatan.github.io/beyz-routine-care/)*

**Bağımlılıklar ve araçlar**
- [x] F0-04 Çekirdek bağımlılıklar (sabit sürüm): `tailwindcss`, `@tailwindcss/vite`, `dexie`, `dexie-react-hooks`, `zustand`, `react-router`, `i18next`, `react-i18next`, `motion`, `lucide-react`, `date-fns`, `@fontsource-variable/nunito`, `@fontsource-variable/literata`. Kurulum yönergeleri Context7 ile doğrulanır.
- [x] F0-05 Test araçları: `vitest`, `fake-indexeddb`, `@testing-library/react`, `jsdom`; Vitest projeleri (node + jsdom), `TZ=Europe/Istanbul`.
- [x] F0-06 npm betikleri: `typecheck`, `test`, `test:watch`, `check:contrast`, `lint` (+ yapı kuralları betiği).
- [x] F0-07 Vite şablon demo içeriğini kaldır (sayaç, örnek görseller, kullanılmayan SVG'ler).

**PWA ve kabuk**
- [x] F0-08 Manifest ve HTML: `name: Beyz Routine&Care`, `short_name` ve `apple-mobile-web-app-title: Beyz Care`; `registerType: 'prompt'` + "Yeni sürüm hazır" bildirimi; `public/theme-init.js`; üretimde CSP meta.
- [x] F0-09 Tasarım token'ları (`src/design/tokens.css`, `@theme inline`, koyu tema varyantı), yazı tipi yığınları, dinamik metin ölçeği ölçümü, `check:contrast` betiği (DESIGN_SYSTEM §2.5 çiftleri). **Skill:** frontend-design.
- [x] F0-10 Temel bileşenler: Button, IconButton, ListGroup/ListRow, Sheet (konumlar, sürükleyerek kapatma, odak tuzağı, geçmiş entegrasyonu, klavye), Toast (geri al), SegmentedControl, Toggle (`switch`), ProgressRing, EmptyState, Skeleton, LargeTitleHeader, TabBar + Hızlı Ekle düğmesi. **Skill:** vercel-react-best-practices, ui-ux-pro-max (UX kuralları).
- [x] F0-11 Uygulama kabuğu: hash yönlendirme, 5 sekme yer tutucu ekranları, Profil alt sayfaları iskeleti, sayfa geçişleri, geri düğmesi, hata sınırları, güvenli alanlar.

**Çekirdek**
- [x] F0-12 `core/time`: `toDayKey`, gün aralıkları, gün başlangıcı (04:00), hafta anahtarı + testler (gece yarısı, sınır, saat dilimi).
- [x] F0-13 `core/db`: Dexie şema v1 (tüm tablolar), `BaseRecord` kancaları (`createdAt`, `updatedAt`, `rev`), yumuşak silme ve 30 günlük temizlik + testler.
- [x] F0-14 `core/i18n`: i18next, tipli anahtarlar, tr çekirdek metinleri, biçim yardımcıları, `trLower` / `normalizeForSearch` + testler.
- [x] F0-15 `core/modules`: tipler, 16 modülün meta verisi, etkin modüller, `dependsOn`; Profil → Modüller anahtarları.
- [x] F0-16 `core/pwa`: standalone algılama, kurulum rehberi (`#/install`), `storage.persist()` + `estimate()`.

**Veri güvencesi**
- [x] F0-17 `core/backup`: gzip + PBKDF2 (600.000) + AES-GCM şifreli dışa aktarma; paylaşım/indirme; içe aktarma (parola → önizleme → tümünü değiştir); tümünü sil (`SİL` onayı). Yedek → sil → geri yükle otomatik testi.
- [x] F0-18 Profil → Veri ekranı: yedek al, geri yükle, depolama kullanımı, tümünü sil.

**Kalite**
- [x] F0-19 Yapı kuralları: modüller arası doğrudan içe aktarma yasağı, bileşenlerde ham hex / px font yasağı, kodda düz Türkçe metin kontrolü (betik tabanlı, CI'da çalışır).
- [x] F0-20 Cihaz doğrulamaları (tablo aşağıda; iPhone bölümü kullanıcıyla 18 Ara).
- [x] F0-21 **Faz kapısı** (ROADMAP §5) → v0.1.0.

### Faz 0 cihaz doğrulama sonuçları

| Konu | Beklenen | Sonuç | Karar |
|---|---|---|---|
| Ana ekrana ekleme → standalone açılış | `navigator.standalone === true` | iPhone ✅ (kullanıcı, 18 Ara): Safari çubukları olmadan tam ekran açılıyor, ad "Beyz Care", çiçek ikonu | Kurulum kapısı yaklaşımı geçerli |
| Uçak modunda açılış | Çevrimdışı tam açılış | Playwright (yayındaki 2.0 sürümü) ✅; iPhone ✅ (kullanıcı, 18 Ara) | — |
| Güvenli alanlar (çentik / Dynamic Island, ana çubuk) | Çakışma yok | iPhone ✅ (kullanıcı, 18 Ara) | — |
| `ui-rounded` / `ui-serif` | SF Pro Rounded / New York görünür | Ayrıca kontrol edilmedi: Faz 0'da `ui-serif` hiçbir ekranda yok, `ui-rounded` yalnızca küçük rakamlarda | Taşındı: rakamlar Faz 1 (su/uyku), New York Faz 5 (Günlük) cihaz kontrolünde. Yoksa Nunito/Literata gömülü yedekler devreye girer |
| `font: -apple-system-body` ile metin ölçeği | iOS metin boyutu değişince ölçek değişir | iPhone ✅ (kullanıcı, 18 Ara) | — |
| `<input type="checkbox" switch>` | Native anahtar | iPhone ✅ (kullanıcı, 18 Ara) | — |
| Paylaşım → Dosyalara Kaydet (yedek) | iCloud Drive'a kaydedilir | iPhone ✅ (kullanıcı, 18 Ara) | — |
| Yedek dosyasını geri yükleme (dosya seçici) | Dosya seçilip açılır | Playwright ✅ (yanlış parola uyarısı, önizleme); iPhone ✅ (kullanıcı, 18 Ara) | — |
| `navigator.storage.persist()` | Sonuç kaydedilir (iOS'ta garanti değil) | iPhone: akış ✅; "Kalıcı depolama" değeri bildirilmedi | Karar değişmez: düzenli yedek hatırlatması (Faz 7) asıl güvence |
| `CompressionStream('gzip')` | Destekleniyor | Playwright ✅; iPhone ✅ (kullanıcı, 18 Ara) (şifreli yedek oluştu) | — |
| `apple-mobile-web-app-status-bar-style: default` | Durum çubuğu tema rengiyle uyumlu (açık/koyu) | iPhone ✅ (kullanıcı, 18 Ara) | — |
| Geri yüklemeden sonra yeniden başlatma | Bugün'e döner, veriler geri gelir | Playwright ✅; iPhone ✅ (kullanıcı, 18 Ara) | — |
| Yeni sürüm bildirimi ("Yenile") | Dağıtımdan sonra görünür, kendiliğinden yenilemez | iPhone ✅ (kullanıcı, 18 Ara) | — |
| Gün Çiçeği yaprak renkleri (`color-mix(in oklch)`) ve açılma animasyonu | Renk geçişleri ve günde bir kez açılma görünür | Playwright ✅; iPhone ✅ (kullanıcı, 18 Ara) | — |
| Fraunces başlık yazısı (gömülü, `SOFT`/`WONK`) | Türkçe harflerle yumuşak serif başlıklar | Playwright ✅; iPhone ✅ (kullanıcı, 18 Ara) | — |
| Yüzen kapsül sekme çubuğu + güvenli alan | Kapsül ana ekran çubuğunun üstünde, içerik altında kalmaz | Playwright 393 ve 320 px ✅; iPhone ✅ (kullanıcı, 18 Ara) | — |

### Faz 0 kapısı — sonuçlar (18 Aralık)

| # | Adım (ROADMAP §5) | Sonuç |
|---|---|---|
| 1 | Görevler | ✅ F0-01…F0-21 |
| 2 | lint · typecheck · test · build | ✅ yerelde ve CI'da (`5d04232`, Actions yeşil); 102 test, kapsam %98 |
| 3 | Playwright duman testi (iPhone 15, WebKit, 393×659) | ✅ 17/17 akış (aşağıdaki liste); açık + koyu ekran görüntüleri; 320 px taşma yok; konsol hatası 0 |
| 4 | Önceki fazların regresyonu | — (ilk faz) |
| 5 | Gerçek iPhone kontrol listesi | ✅ kullanıcı (kurulum, görünüm, ayarlar, yedek döngüsü, çevrimdışı) |
| 6 | Performans bütçesi | ✅ ilk sayfa JS 214,4 KB gzip (≤ 250) |
| 7 | Hızlı erişilebilirlik | ✅ 136 kontrast çifti; ✅ VoiceOver ile 3 akış (kullanıcı) |
| 8 | TASKS / ROADMAP güncel | ✅ |
| 9 | `v0.1.0` etiketi + yayın | ✅ `package.json` 0.1.0, `v0.1.0` etiketi, GitHub Pages |
| 10 | Kullanıcı onayı | ✅ "hepsi tamam, v0.1.0 yayınla" (18 Ara). Faz 1 kullanıcı başlat deyince |

**Faz 0 duman testi akışları** (sonraki fazların regresyon listesi; betik: `.playwright-mcp/smoke-f0.js`, yerel):
1. Temiz profil → kurulum kapısı (`#/install`) → "Yine de tarayıcıda dene" → Bugün.
2. Bugün: 24 yaprak, "Başlarken" 3 adım. Takvim: ileri/geri ay, gün seçimi, "Bugün". Analiz: 7 gün.
3. Hızlı Ekle: aç, Kapat düğmesi, Escape.
4. Modüller: 5 modül + Planlayıcı (Görevler birlikte açılır, bildirim); Görevler'i kapatma onayı → Vazgeç.
5. Geri düğmesi; Profil "7 modül açık"; Görünüm: Koyu → Açık → Sistem; Hatırlatmalar, Kaynaklar, Hakkında.
6. Veri: şifreli yedek → indirme → "Yedek hazır"; tümünü sil (`SİL`) → boş açılış; geri yükle: yanlış parola uyarısı →
   doğru parola → önizleme → tümünü değiştir → veriler geri.
7. Azaltılmış hareket: çiçek açılmaz, sayfa geçişi solma.
8. Yayındaki site: önbellek → çevrimdışı yeniden yükleme → Bugün ve tembel bir sayfa açılır.

Gözlem: geri yüklemeden sonra Profil'de "Henüz yedek yok" yazar; `lastBackupAt` cihaza özgüdür ve yedekle taşınmaz
(`BACKED_UP_META`; DATABASE §3 `appMeta`, §7). Beklenen davranış.

### Faz 0 notları ve kararlar

- **Context7** bu oturumda kimlik doğrulaması beklediği için (yalnızca `authenticate` aracı vardı) kurulum yönergeleri
  kurulan paketlerin kendi tip tanımları ve dosyalarından doğrulandı (react-router `createHashRouter`, vite-plugin-pwa
  `useRegisterSW`, Dexie `EntityTable`/kancalar, Vitest `projects`, i18next `initAsync`/`ResourceNamespaceMap`).
  Kullanıcıdan beklenen: `/mcp` → context7 → OAuth.
- Sürümler `package.json`'da tam sabitlendi (React 19.3.1, Vite 8.4.4, TS 7.0.2, Tailwind 4.3.5, Dexie 4.4.7, RR 8.5.5,
  Motion 15.0.3, i18next 27.2.13, Vitest 5.1.2 …).
- `npm audit`: 4 orta düzey uyarı yalnızca derleme zamanı `workbox-build → glob/minimatch` zincirinde; düzeltme
  vite-plugin-pwa'yı 1.x'e düşürdüğü için uygulanmadı. Faz kapılarında yeniden bakılır.
- İlk sayfa JS: **207,7 KB gzip** (bütçe 250 KB). Tarih biçimi `Intl` ile yapılarak ~7 KB kazanıldı. Faz 1'de kadran
  ve widget'lar eklenince bütçe sıkışabilir; aday iyileştirmeler: Hızlı Ekle panelini tembel yüklemek, Motion
  `animate` içe aktarımını panel parçasına taşımak.
- ≥ 900 px kenar navigasyonu (DESIGN_SYSTEM §4.4) ertelendi `[-]` → Faz 7 cila; şimdilik içerik 600 px ortalı.
- Lucide 1.94'te yüz ikonlarının adları değişti; DESIGN_SYSTEM §11 güncellendi.
- Koyu temada vurgu zeminleri açık ton olduğu için vurgu üstü metin `on-accent` token'ı (koyuda `#14121B`) eklendi.
- **Kullanıcı kararı (17 Ara):** "UI/UX berbat, en güzel ve pratik hâle getir." Yer tutucu ekranlar yeniden tasarlandı:
  Bugün'de canlı Ritim Kadranı iskeleti (saat işaretleri, günün geçen kısmı, şimdi ibresi — F1-10'un veri katmanları
  hariç geometri kısmı öne çekildi) + "Başlarken" adım listesi + açık modüller; Takvim'de gerçek ay ızgarası; Analiz'de
  haftalık şerit; Hızlı Ekle'de örnek cümleler; Profil'de kimlik başlığı ve satırlarda durum; Modüller'de açıklamalar.
  İlk sayfa JS 213,2 KB gzip.
- Uygulama ikonu: marka lavantasında basit kadran motifi (`public/favicon.svg`), gerçek logo gelene kadar.
- **Kullanıcı kararı (18 Ara):** "UI/UX inanılmaz banal, basmakalıp; yapay zekâyla yapıldığı çok belli. Kadınlara yönelik
  cıvıl cıvıl ve güzel bir tasarım istiyorum." → DESIGN_SYSTEM **2.0 "Gün Çiçeği"** (önce doküman, sonra kod):
  - Ritim Kadranı 24 yapraklı bir gün çiçeğine dönüştü: her yaprak bir saat, rengi o saatin gökyüzü rengi
    (`design/dial/petals.ts`, tarayıcıda `color-mix(in oklch)`); yaşanan saatler tam renk, gelecek saatler soluk; şimdi
    işareti güneş/ay; günün ilk açılışında yapraklar 04:00'ten başlayarak açar (`useFirstBloom`).
  - Bahar bahçesi paleti: allık pembesi zemin, mürdüm metin, ahududu vurgu (`accent`); aileler canlı pasteller + yeni
    `pop` tonu; yeni `sun` (ayçiçeği) ailesi — Ruh hali ve Hedefler buna geçti (`ColorFamily` birleşimine ekleme, göç yok).
  - Başlık yazısı Fraunces (gömülü `@fontsource-variable/fraunces` 5.3.2, `full` eksenler, latin + latin-ext); gövde
    sistem yazısı kaldı. İkon çizgisi 2. Anahtarların açık rengi `sage-mid`.
  - Yüzen kapsül sekme çubuğu (iOS 26 gibi), çiçek biçimli Hızlı Ekle (`Bloom`), renk bloklu modül kartları ve
    "Başlarken" kartı, hap düğmeler, takvimde çiçekle seçili gün, profilde çiçek avatar; uygulama ikonu yeni çiçek.
  - Ölçümler: ilk sayfa JS **214,4 KB gzip**; önbellek 1,13 MB (Fraunces ~226 KB); kontrast 136/136; testler yeşil;
    Playwright WebKit 393×659 açık/koyu + 320 px, konsol hatası yok.
  - Not: güncel Playwright MCP, WebKit 2412 istedi; `npx @playwright/mcp install-browser webkit` ile kuruldu.

---

## Faz 1 — Günlük döngü (v0.2.0)

- [x] F1-01 `recharts` (3.11.3), `@dnd-kit/react` + `@dnd-kit/dom` (0.5.4), sabit sürüm + sarmalayıcılar: `design/charts`
  (`ChartFrame`, tembel `TimeSeriesChart`, `theme.ts`) ve `design/sortable` (`SortableList`, `SortableItem`, `moveItem`).
- [x] F1-02 Onboarding (M01): adımlar, modül seçimi hazır setleri, atlanabilir alanlar, Profil'den düzenleme.
- [x] F1-03 Su alan mantığı: `computeWaterGoal` + kaynak dökümü + hedef geçmişi + testler.
- [x] F1-04 Su modülü (M07): kayıt, bardaklar, modül ekranı, grafik, widget'lar, hızlı eylemler, NLP eşleştiricileri, hatırlatma sağlayıcısı.
- [x] F1-05 Uyku alan mantığı: süre, uyanış gününe atama, uyanıklık, çakışma, dairesel düzen, sosyal jetlag + testler.
- [x] F1-06 Uyku modülü (M08): elle kayıt, Uyuyorum/Uyandım, ekran, grafik, widget, NLP.
- [x] F1-07 Ruh hali ve enerji (M10): ölçek seçici, duygular/bağlamlar, ekran, haftalık grafik, widget, NLP.
- [x] F1-08 Kafein alan mantığı: kalan miktar, son kahve saati + testler; içecek kütüphanesi değerlerini USDA FoodData Central ve Türk kahvesi literatürüyle kesinleştir (PRD R15 güncellenir).
- [x] F1-09 Kafein modülü (M13 + X05): kayıt, içecek yönetimi, eğri grafiği, widget, NLP.
- [x] F1-10 Ritim Kadranı: geometri, saat işaretleri, şimdi ibresi, uyku ve kafein katmanları, su merkezi (dokun / uzun bas), erişilebilir özet, ilk açılış animasyonu, azaltılmış hareket. **Skill:** frontend-design.
- [x] F1-11 Bugün ekranı (M02): başlık, öne çıkan kart (X04 temel), widget ızgarası S/M/L, düzenleme modu, düzen kalıcılığı.
- [x] F1-12 Hızlı Ekle paneli: doğal dil alanı, çip önizlemesi, hızlı eylemler, son kullanılanlar, geri al.
- [x] F1-13 `core/nlp`: normalleştirme, Türkçe ek ayırma, tarih/saat ifadeleri, eşleştirici çerçevesi + ≥40 cümlelik test seti.
- [x] F1-14 Zaman çizelgesi (X03): sağlayıcı birleştirme, kaydırarak sil + geri al, düzenleme, süzme.
- [x] F1-15 Check-in (X01): sabah ve akşam akışı, yarıda kalma / devam.
- [x] F1-16 Hatırlatma motoru: oluşumlar, zamanı gelen / kaçırılan, üst bant, sessiz saatler, içeriği gizle; su ve check-in sağlayıcıları.
- [x] F1-17 Temel grafikler (M20): su/kafein çubuk, uyku süresi, ruh hali haftası, dönem seçici, tablo alternatifi.
- [x] F1-18 Profil: bilgileri düzenle, görünüm, gün başlangıcı, Kaynaklar sayfası (R1–R21).
- [~] F1-19 **Faz kapısı** → v0.2.0 (iPhone'da bir günlük gerçek kullanım dahil).

### Faz 1 notları ve kararlar

- **F1-01 (18 Ara):** Context7 hâlâ yetkilendirilmemiş (`/mcp` → context7 → OAuth bekliyor); API'ler kurulu paketlerin tip
  tanımları ve kaynağından doğrulandı (Recharts 3.11 `responsive`, `isAnimationActive: 'auto'` azaltılmış hareketi izler,
  özel `Tooltip` içeriği; dnd-kit 0.5.4 `DragDropProvider`, `useSortable`, `isSortable`, `Accessibility.configure`).
- Grafik renk sırası dataviz `validate_palette.js` ile seçildi: gök → nane → leylak → kayısı → gül → ayçiçeği. Koyu temada
  `mid` tonları önerilen açıklık bandının üstündeydi; tonu koruyup banda çekildi (açık + iki koyu zemin: tüm denetimler geçti).
- Grafik kuralları DESIGN_SYSTEM §7'ye yazıldı (≤ 24 px çubuk, 4 px uç, ≤ 3 kılavuz çizgisi, tek seride lejant yok, değer kartı,
  "Tablo olarak göster"). `niceTicks` 2 ve 3 çizgiyi karşılaştırıp en az boşluk bırakanı seçer.
- Yeni güvenceler: yapı kuralı 6 (kütüphanelerin tek evi) ve `npm run check:bundle` (CI). Sızıntı testi: Bugün'e statik
  içe aktarma eklenince denetim iki kütüphaneyi de yakaladı ve 373 kB ile bütçeyi aştı; geri alındı. Şu an 212,4 kB.
- Geliştirici galerisi `#/dev` (yalnızca dev): Playwright'ta açık/koyu grafikler, dokununca değer kartı, tablo görünümü,
  klavyeyle sıralama + Türkçe duyurular doğrulandı. **Cihazda doğrulanacak:** dokunarak sürükleme (iPhone öykünmesinde
  fare olayları sürüklemeyi başlatmıyor; F1-11 widget düzenleme ile birlikte gerçek iPhone'da denenecek).
- **F1-03 / F1-05 (18 Ara):** `modules/water/domain/goal.ts` (EFSA/ACSM hedefi, 50 ml yuvarlama, hedef geçmişi) ve
  `modules/sleep/domain/sleep.ts` (süre, uyanış günü, saatten aralık, doğrulama, dairesel orta nokta, sosyal jetlag); 18 test,
  PRD M07/M08 kabul örnekleri dahil.
- **F1-08 (18 Ara, tamam):** Türk kahvesi değeri Hancı ve ark. 2013 (Düzce Tıp Fak Derg 15(3):34–38, 858 mg/L) ile
  kesinleşti: 65 ml fincan ≈ 56 mg (PRD R15b). Diğer içecekler USDA FDC (R15a). Kütüphane `modules/caffeine/domain`.
- **F1-04…F1-09 modüller:** her modül `light.ts` (widget, hızlı eylem, NLP, kadran, akış, check-in adımı, paneller, grafik,
  kurulum) + tembel ekran. Ruh hali kaydında `mood` isteğe bağlı oldu: yalnızca enerji söylenirse ruh hali uydurulmaz
  (DATABASE `moodEntries`). Kafein içecek tohumlaması canlı sorgudan çıkarıldı (liveQuery salt okunur; Dexie hatası).
- **F1-10 kadran:** uyunan saatin yaprağı (≥ 30 dk) kapanır; kafein işaretleri 25 dk içinde kümelenir (sayı rozeti);
  merkez su kabı (dokun: bardak, basılı tut: miktar). Su seviyesi `sky-ink` (ilerleme tonu); yazının suyun altında kalan
  kısmı `surface` (kontrast denetimi `sky-mid` üzerinde hiçbir metnin 4,5'e ulaşmadığını yakaladı; DESIGN_SYSTEM §6.1).
- **F1-11 Bugün:** düzen `dashboardLayouts`'ta; yeni açılan modülün kartı bir kez eklenir, kaldırılırsa geri gelmez
  (`placedModules`); kapalı modülün kartı saklanır, modül açılınca geri döner. Her kart kendi hata sınırında.
  Öne çıkan kart: sabah check-in → akşam check-in → yatmadan önceki son saat ("Uyuyorum").
- **F1-12 / F1-13:** Hızlı Ekle çip önizlemesi, alternatifler, son kullanılan kısayollar önde (`localStorage`, yalnızca
  sıra). Tarihli metin için "2. aşamada" notu (görevler Faz 2). Türkçe cümle seti 41 test / 45+ cümle (`src/app`).
- **F1-14 akış:** saat grupları, modül süzgeci, sola kaydırarak sil + geri al; sil düğmesi klavyeyle de odaklanır.
- **F1-15 check-in:** modül adımları + niyet/şükran; `checkins.passedSteps` ile kaldığı yerden devam (DATABASE).
  Faz 1 kapsamı PRD §6.2'ye yazıldı (öncelikler F2, ilaçlar F3, günlük F5).
- **F1-16 hatırlatma:** son 15 dk = bant, 24 saate kadar = Kaçırılanlar; aynı kaynağın yalnızca en yenisi; erteleme
  15 dk; sessiz saatte bant yok; "İçeriği gizle" varsayılan açık. Check-in hatırlatma saatleri PRD §6.2'ye yazıldı;
  sabah hatırlatması aralığı kapanınca düşer.
- **Panel geçmişi düzeltmesi:** StrictMode çift efektinde `history.back()` WebKit'te yeniden açılan paneli kapatıyordu;
  geri alma bir görev ertelendi ve yeniden kayıt iptal ediyor (`sheetStack.ts`).
- **F1-17 Analiz:** Hafta / Ay / Yıl, önceki/sonraki (geleceğe gitmez); yılda her ay kayıtlı günlerin ortalaması
  (ekranda yazıyor). Uyku süresi çizgi (PRD M20).
- **F1-18 Profil:** Bilgilerim (tüm alanlar isteğe bağlı, anında kaydedilir), gün başlangıcı 00–06, Kaynaklar R1–R21.
- **Kullanıcı kararı (19 Ara) → tasarım 2.1:** "Koyu modu kaldır; arka plan açık temadaki pembenin biraz daha yoğun hali
  olsun; cıvıl cıvıl bir tasarım istiyorum." Önce DESIGN_SYSTEM (2.1), sonra kod: tek açık tema (tema ayarı, Görünüm
  ekranı, `theme-init.js`, `settings.theme` kaldırıldı; `color-scheme: light`), zemin `#FFE2EC` şeker pembesi, `fill`
  tonları doygunlaştı, `ink-3` / `accent-fill` / `sage-mid` / `sun-mid` pembe zeminde eşikleri korumak için ayarlandı
  (kontrast 70/70). Sekme başlıklarına üç çiçekli "başlık bahçesi" (5 yapraklı `blossom` biçimi), Profil ana ekranı renk
  bloklu kutucuklar, widget ikonları beyaz çiçek rozetinde, "Başlarken" kartı leylak.
- **Yerel tip denetimi (19 Ara):** TS 7 bu Windows/OneDrive klasöründe modüllerin `i18n/types.d.ts` dosyalarını `include`
  ile bulmuyordu (temiz `tsc -b --force` 335 hata; CI'da Linux'ta yeşildi). Her modülün `i18n/index.ts` dosyası artırımı
  `import type {} from './types.d.ts'` ile açıkça içe aktarıyor (ARCHITECTURE §18).
- **F1-02 onboarding:** 10 adım, hepsi atlanabilir; tümü atlanırsa "Sağlık" seti. Yalnızca ana ekran uygulamasında
  (veya iOS dışı tarayıcıda) ve hiç modül kaydı olmayan kurulumda açılır; v0.1.0 kurulumu tamamlanmış sayılır.
  Kalıcı depolama isteği onboarding sonuna taşındı. Modül sözleşmesine `setup` eklendi (ARCHITECTURE §5 güncel).

### Faz 1 kapısı — sonuçlar (18 Aralık, otomatik bölüm)

| # | Adım (ROADMAP §5) | Sonuç |
|---|---|---|
| 1 | Görevler | ✅ F1-01…F1-18; F1-19 iPhone günü bekliyor |
| 2 | lint · typecheck · test · build | ✅ yerelde ve CI'da (`8bef4e7`, Actions yeşil, Pages yayını); 213 test (26 dosya), kapsam %93,7 |
| 3 | Playwright duman testi (iPhone 15, WebKit, 393×659, üretim derlemesi) | ✅ aşağıdaki akışlar; açık + koyu; konsol hatası 0 |
| 4 | Faz 0 regresyonu | ✅ kurulum kapısı, 5 sekme, Profil alt sayfaları, tema; yedek döngüsü otomatik testte |
| 5 | Gerçek iPhone kontrol listesi | ⏳ kullanıcı (aşağıdaki liste + bir günlük kullanım) |
| 6 | Performans bütçesi | ✅ ilk sayfa JS 229,9 KB gzip (≤ 250); Recharts ve dnd-kit ayrı parçalarda |
| 7 | Hızlı erişilebilirlik | ✅ 140 kontrast çifti (yeni: rozet, su yazısı); ⏳ VoiceOver ile 3 akış (kullanıcı) |
| 8 | TASKS / ROADMAP güncel | ✅ |
| 9 | `v0.2.0` etiketi | ⏳ iPhone günü ve onaydan sonra |
| 10 | Kullanıcı onayı | ⏳ |

**Faz 1 duman testi akışları** (üretim derlemesi, temiz profil):
1. Kurulum kapısı → tarayıcıda dene → Profil → Modüller'den Su, Uyku, Ruh hali, Kafein → Bugün'de 4 kart.
2. Hızlı Ekle: "23:30-07:00 uyudum", "09:00 türk kahvesi", "2 bardak su", "ruh halim 4 enerjim 4" → doğru çipler, kayıt.
3. Kadran: kapanan uyku yaprakları, kafein işareti, su merkezi dokunuşu (+200 ml), erişilebilir özet tüm modülleri okur.
4. Akış: 5 kayıt saat gruplarında; süzgeç; kaydırarak sil + geri al (dev'de).
5. Kart düzenleme: boyut, kaldır + katalogdan ekle, yeniden yüklemede düzen korunur (dev'de).
6. Check-in: `#/?checkin=evening` → adım 1 → kapat → yeniden aç → adım 2'den devam → bitti (dev'de).
7. Analiz: Hafta / Ay / Yıl, önceki/sonraki. 8. Modül ekranları, Profil alt sayfaları, onboarding (10 adım, veriler kaydı).

**Faz 1 iPhone kontrol listesi (kullanıcıyla):**
- [ ] Ana ekran uygulamasında sabah check-in → gün içi Hızlı Ekle kayıtları → akşam check-in (bir gün boyunca).
- [ ] Kadran: suyun yükselişi, uyku yaprakları, merkeze dokun / basılı tut (miktar paneli).
- [ ] Kartlarda uzun bas → düzenleme; tutamaktan sürükle (dokunmatik; Faz 1-01'den kalan doğrulama), kaydırmayla çakışmıyor.
- [ ] Akışta parmakla sola kaydırarak sil, geri al.
- [ ] Hatırlatma bandı (su aralığı veya check-in), ertele / kapat; sessiz saatler.
- [ ] Uygulamayı kapatıp açınca veriler ve düzen yerinde; uçak modunda açılıyor.
- [ ] VoiceOver: Hızlı Ekle, check-in, kadranın özeti + "Günün akışı".

## Faz 2 — Planlama (v0.3.0)

Başlangıç: 19 Ara, kullanıcının "diğer geliştirmelere devam et" kararıyla (Faz 1'in iPhone günü paralel bekliyor).

- [x] F2-01 Tekrar motoru `core/time/recurrence.ts` (`occursOn`, `nextOccurrence`, `occurrencesBetween`, `dueAfterCompletion`):
  her gün, haftanın günleri, ayın günü (kısa ayda son güne), yıllık (29 Şubat → 28 Şubat), her N günde, tamamlandıktan
  N gün sonra, döngüsel; 14 uç durum testi.
- [x] F2-02 Görev alan mantığı (`modules/tasks/domain`): Bugün (gecikmiş + bugün), Yaklaşan, sıralama, tamamlama planı
  (tekrarlı görev sonraki güne, geçmişe yığılmaz), erteleme, saat anı; 12 test.
- [x] F2-03 Görevler (M04): depo (ekle/düzenle/tamamla/ertele/sil + geri al, alt görevler, listeler, planlayıcı için
  `scheduleTask`/`moveTaskToDay`), ekran (Bugün / Yaklaşan / Listeler / Biten), düzenleyici (tarih çipleri, saat,
  öncelik, liste, etiket, süre, hatırlatma, tekrar, not, alt görevler), görev satırı (sağa tamamla, sola sil/ertele,
  uzun bas menü, nötr "Gecikti"), widget, Hızlı Ekle eylemi; depo testleri.
- [x] F2-04 Doğal dilde tarihli görevler (`modules/tasks/nlp.ts`): "yarın 10'da diş hekimi", "cuma fatura öde",
  "2 saat sonra annemi ara", "pazartesiye …", "12 ocak …"; tanınmayan metin düşük güvenle görev seçeneği. NLP testi 52.
- [x] F2-05 Rutinler (M05): depo (adım işaretleme + bağlı modül eylemi ve geri alma, gün tamamlama oranı), ekran (zaman
  dilimi renkli kartlar), düzenleyici (adımlar, süre, su bağlantısı, günler, hatırlatma), çalıştırma modu (adım adım,
  sayaç, düzeltilebilir liste), widget; depo + alan testleri.
- [x] F2-06 Alışkanlık alan mantığı (M06 + X10): dönemler, esnek seri, 30 gün tutarlılık, zor gün/hasta/izinli ve izin
  günü; 14 test (PRD kabul örnekleri dahil).
- [x] F2-07 Alışkanlıklar (M06): depo (günde tek kayıt, izin günü), ekran (tutarlılık önde, seri, 14 günlük şerit),
  düzenleyici (tür, hedef, sıklık, renk, simge, hatırlatma, modül bağlantısı), işaret (çiçek), widget (tek dokunuş zor
  gün), Hızlı Ekle paneli, `core/dayflags`; depo testleri.
- [x] F2-08 Takvim (M19): Ay (modül katman noktaları + açılıp kapanan katmanlar + gün ayrıntısı: plan, kayıtlar, bu güne
  ekle), Hafta (7 gün şeridi), Gün (24 saat ızgarası); `#/calendar?view=&date=`.
- [x] F2-09 Planlayıcı (M03): gün ızgarası (uyku/iş bandı, şimdi çizgisi, geçmiş soluk, çakışanlar yan yana, gece
  yarısında bölme), sürükle (15 dk), alt kenardan süre, yapışkan saatsiz görev tepsisi, haftada günler arası sürükleme,
  "Bugünün planı" widget'ı; saf geometri `features/calendar/planner.ts` + 9 test.
- [x] F2-10 Kadran işaretleri (saatli görev, rutin), hatırlatma sağlayıcıları (görev, rutin, alışkanlık), check-in
  adımları (sabah 3 öncelik; akşam yarının önceliği + işaretlenmemiş alışkanlıklar), modül sözleşmesi: `agenda`,
  `calendarDays`, `metrics`, geri alınabilir `actions`.
- [x] F2-11 Tasarım 2.1 (kullanıcı kararı): koyu tema kaldırıldı, şeker pembesi zemin, başlık bahçesi, Profil kutucukları.
- [~] F2-12 **Faz kapısı** → v0.3.0 (otomatik bölüm ✅; iPhone kontrolü bekleniyor).

### Faz 2 notları ve kararlar

- **Context7** hâlâ yetkilendirilmemiş; yeni kütüphane API'si kullanılmadı (planlayıcı sürüklemesi kendi işaretçi
  mantığıyla, dnd-kit'e dokunulmadı).
- **Planlayıcı = Takvim'in Hafta/Gün görünümleri** (PRD §5.1). Planlayıcı modülü açıkken sürükleme, süre ve tepsi
  etkin; kapalıyken salt okunur. Telefonda hafta 7 şerit alt alta (PRD M03 notu). Haftanın odağı / hedef özeti Faz 5.
- **Takvim günü gece yarısında başlar**, kayıtlar kendi gününü (04:00) korur; gün ızgarası 00:00–24:00, gece yarısını
  aşan blok iki günde kesik kenarla.
- **Modül eylemleri geri alınabilir** (`{ run → kayıt id, revert }`); rutin çalışması `actionRefs` saklar (DATABASE).
  Tarayıcıda doğrulandı: "Bir bardak su" adımı işaretlenince 1 su kaydı, işaret kalkınca 0.
- **Bağlı alışkanlık** kayıt yazmaz; modülün günlük metriği eşiği geçince kendiliğinden "yapıldı" sayılır (su ml / %,
  uyku dakikası).
- **Zor gün modu:** zor gün ve hastalıkta sayılı/süreli hedefler yarıya iner; işaretli (veya izin günü) gün seriyi
  bozmaz ve tutarlılık paydasından çıkar. Alışkanlık widget'ında tek dokunuşla "Zor gün modu".
- Rutin ve alışkanlık kaydedilirken taslaktaki `id: undefined`'ın oluşturulan kimliği ezmesi tarayıcı denemesinde
  yakalandı ve düzeltildi; depo testleri bu durumu artık kapsıyor.
- Geçmiş güne kayıt (M19 kabulü): su, kafein, ruh hali ve uyku panelleri `props.at` ile o günde açılır.
- Sabah check-in'de seçilen öncelikler `checkins.steps.priorityTaskIds`'e yazılıyor; Bugün'de öne çıkarılması sonraki
  cila işi (Faz 7) olarak not edildi.
- İlk sayfa JS 231,2 KB gzip (bütçe 250); yeni modüller ayrı parçalarda.

### Faz 2 kapısı — sonuçlar (19 Aralık, otomatik bölüm)

| # | Adım (ROADMAP §5) | Sonuç |
|---|---|---|
| 1 | Görevler | ✅ F2-01…F2-11 |
| 2 | lint · typecheck · test · build | ✅ yerelde; 294 test (34 dosya), kapsam satır %96,2 |
| 3 | Playwright duman testi (iPhone 15, WebKit, 393×659) | ✅ aşağıdaki akışlar (tek tema) |
| 4 | Faz 0–1 regresyonu | ✅ Bugün, Hızlı Ekle (su/kafein/uyku/ruh hali), akış, Profil, Analiz |
| 5 | Gerçek iPhone kontrol listesi | ⏳ kullanıcı (aşağıda) |
| 6 | Performans bütçesi | ✅ 231,2 KB gzip |
| 7 | Hızlı erişilebilirlik | ✅ kontrast 70/70 (tek tema); ⏳ VoiceOver (kullanıcı) |
| 8 | TASKS / ROADMAP güncel | ✅ |
| 9 | `v0.3.0` etiketi | ⏳ iPhone kontrolü ve onaydan sonra |
| 10 | Kullanıcı onayı | ⏳ |

**Faz 2 duman testi akışları:** Görevler'i aç → Hızlı Ekle "yarın 10'da diş hekimi", "bugün 18:00 fatura öde",
"kitap oku" → Görevler Bugün/Yaklaşan; rutin oluştur (su bağlantılı adım) → çalıştır → işaretle/kaldır (su kaydı 1 → 0);
üç alışkanlık (sayılı, su hedefine bağlı, haftada 3) → işaretle; Planlayıcı'yı aç → saatsiz görevi tepsiden ızgaraya
sürükle (14:30–15:00 kaydedildi); Takvim Ay (noktalar, katmanlar, gün ayrıntısı), Hafta, Gün; Bugün kartları.

**Faz 2 iPhone kontrol listesi (kullanıcıyla):**
- [ ] Görev satırında parmakla sağa kaydır (tamamla) / sola (sil, ertele) + geri al; uzun bas menüsü.
- [ ] Gün görünümünde görevi basılı tutup başka saate sürükleme, alt kenardan süre değiştirme; sürüklerken sayfa kaymıyor.
- [ ] Tepsideki saatsiz görevi ızgaraya bırakma; hafta görünümünde görevi başka güne taşıma.
- [ ] Rutini çalıştırma modunda bitirme; su bağlantılı adım su toplamına ekleniyor, işaret kalkınca düşüyor.
- [ ] Alışkanlık işaretleme, "Zor gün modu" tek dokunuş; akşam check-in'de işaretlenmemiş alışkanlıklar.
- [ ] Görünüm: pembe zemin, başlık çiçekleri ve renkli kartlar iOS koyu modunda da açık kalıyor.

## Faz 3 — Döngü (v0.4.0)

Başlangıç: 19 Ara, kullanıcının "3. faza geç" kararıyla (Faz 1 ve 2'nin iPhone kontrolleri paralel bekliyor).

- [x] F3-01 Kaynak doğrulaması (CLAUDE.md kural 4): FIGO System 1 [R7] (24–38 gün, kanama ≤ 8 gün, düzenlilik 18–25 yaş ≤ 9,
  26–41 ≤ 7, 42–45 ≤ 9 gün), Wilcox 1995 [R8] (ovülasyon gününde biten 6 günlük pencere), Bull 2019 [R9] (luteal 12,4 gün,
  %95 7–17) birincil kaynaklardan teyit edildi. Hiç bilgi yokken döngü uzunluğu için **R22** Fehring 2006 (28,9 gün) eklendi;
  kanama süresi için doğrulanmış bir ortalama bulunamadığından varsayılan **uydurulmadı** (PRD M09 adım 2 notu).
- [x] F3-02 `predictCycle` (`modules/cycle/domain`): tamamlanan döngüler, 15/60 gün dışı "olası eksik kayıt", son 6 döngünün
  yeniliğe ağırlıklı ortalaması, örneklem SD belirsizliği (yoksa ±3/±7), ovülasyon 12–16 gün önce, pencere −5/+1, evreler,
  FIGO düzensizlik eşiği, nazik yönlendirme, hormonal yöntem, gebelikte duraklama, onboarding tarihinden ileri taşıma;
  `dayMark` (§2.6 renk dili), `symptomDays`. **6 PRD senaryosu** elle hesaplanmış beklenen değerlerle + 9 kural testi.
- [x] F3-03 Veri: regl başlat/bitir (çift kayıt yok), dönem düzenle/sil (geri al), günlük kanama/semptom/akıntı/not (tekil
  `dayKey`: silinmiş satır geri getirilir), ayarların savunmacı okunması, yaş; depo testleri.
- [x] F3-04 Döngü ekranı: özet (döngü günü, evre, en olası gün + aralık, doğurganlık penceresi + sabit uyarı), notlar
  (hormonal, düzensizlik, olası eksik kayıt, kapatılabilir nazik yönlendirme, gebelikte duraklama), renk dilli takvim +
  gösterge, regl kayıtları, döngü geçmişi çubukları, istatistikler (ortalamalar, değişkenlik, döngü gününe göre semptomlar —
  en az 3 döngüden), yıllık harita (12 × 31), bilgi paneli; ayarlar paneli (ortalamalar, düzen, hormonal yöntem).
- [x] F3-05 Kadranın döngü bandı (0,44 D) ve erişilebilir özet cümlesi; Bugün widget'ı (gün, evre, tahmini sonraki regl,
  "Regl başladı/bitti").
- [x] F3-06 Takvim sekmesinde Döngü katmanı (`dayMarks` sağlayıcısı + `MarkedDay`; ekran okuyucu etiketleri §2.6).
- [x] F3-07 Hızlı Ekle: "Regl başladı / bitti / Döngü kaydı" eylemleri; doğal dil "regl oldum", "dün reglim başladı",
  "adetim bitti", "kramp ve baş ağrısı", "lekelenme" ("5 adet paket geldi" regl sayılmaz). NLP testi 60.
- [x] F3-08 Analiz'de döngü bölümü (geçmiş + istatistikler + uyarı); akışta regl başlangıç/bitiş ve günlük kayıt.
- [x] F3-09 Onboarding döngü adımı (Faz 1'den) tahminin başlangıç kaynağı; Profil → Kaynaklar'a R22.
- [~] F3-10 **Faz kapısı** → v0.4.0 (otomatik bölüm ✅; iPhone + VoiceOver kontrolü bekleniyor).

### Faz 3 notları ve kararlar

- **Belirsizlik saf standart sapmadır** (PRD M09 adım 4); kayıtlar birebir aynıysa aralık tek gündür (yapay alt sınır yok,
  kaynaksız sayı eklenmedi).
- **Ovülasyon/pencere genişliği** PRD kuralı gereği belirsizlikle büyür (14 ± 2 + SD, pencere −5/+1); ekranda "tahmini" ve
  aralıkla, yanında sabit uyarı metni.
- **Takvimde tahmin yalnızca bir sonraki döngü için** çizilir; uzak aylara belirsizliği artan çoklu tahmin yayılmadı
  (kaynaklı bir genişleme kuralı yok).
- **Gecikme** yalnızca kayıtlı reglden sonra; kayıt yokken onboarding tarihi bütün döngülerle ileri taşınır ve bu açıkça yazar.
- Nazik yönlendirme kapatılınca o döngü boyunca gizli kalır (`gentleDismissedFor`); yeni döngüde koşul sürüyorsa yeniden çıkar.
- Evre örüntüleri ve semptom istatistikleri yalnızca kullanıcının kendi verisinden, en az 3 tamamlanmış döngüyle (X07).

### Faz 3 kapısı — sonuçlar (19 Aralık, otomatik bölüm)

| # | Adım (ROADMAP §5) | Sonuç |
|---|---|---|
| 1 | Görevler | ✅ F3-01…F3-09 |
| 2 | lint · typecheck · test · build | ✅ yerelde; 322 test (36 dosya), kapsam satır %96,7 (`cycle.ts` %99) |
| 3 | Playwright duman testi (iPhone 15, WebKit, 393×659) | ✅ döngü ekranı, kadran bandı, takvim katmanı; Faz 0–2 regresyonu |
| 4 | Önceki fazların regresyonu | ✅ |
| 5 | Gerçek iPhone kontrol listesi | ⏳ kullanıcı (aşağıda) |
| 6 | Performans bütçesi | ✅ ilk sayfa JS 231,7 KB gzip |
| 7 | Hızlı erişilebilirlik | ✅ yeni çiftler mevcut token'larla (on-period/period 6,33; rose-ink/rose-fill 5,03; sky-ink/sky-fill 5,34); ⏳ VoiceOver |
| 8 | TASKS / ROADMAP güncel | ✅ |
| 9 | `v0.4.0` etiketi | ⏳ onaydan sonra |
| 10 | Kullanıcı onayı | ⏳ |

**Faz 3 iPhone kontrol listesi (kullanıcıyla):**
- [ ] Döngü modülünü aç; "Regl başladı" → birkaç gün sonra "Regl bitti"; günlük kanama ve semptom kaydı.
- [ ] Geçmiş reglleri "Geçmiş regl ekle" ile gir; 3 döngüden sonra tahminin kaynağı "kayıtlarından" olur, aralık daralır.
- [ ] Kadranın dış bandı ve Takvim → Ay görünümündeki döngü renkleri; gösterge okunuyor.
- [ ] VoiceOver: takvimde kayıtlı gün "Regl, kayıtlı", tahmin "Tahmini regl", pencere "Tahmini doğurganlık penceresi" okunuyor.
- [ ] Hormonal yöntem açıkken pencere ve ovülasyon kayboluyor; Profil'de gebelik seçilince tahminler duruyor.

## Faz 4 — Bakım ve beden (v0.5.0 — MVP)

- [ ] İlaç/vitamin (M12 + X08): programlar, uyum, stok, kadran işaretleri, kaçırılanlar akışı.
- [ ] Kilo ve ölçüler (M11 + X06): eğilim, sayıları gizle, BMI ve bel/boy bilgisi.
- [ ] Egzersiz (M14): kayıt, haftalık hedef, su hedefi eki.
- [ ] Beslenme (M15): öğün kaydı, fotoğraf sıkıştırma, depolama göstergesi; yedekte fotoğraf seçeneği.
- [ ] Faz kapısı + **MVP kabulü** (1 haftalık gerçek kullanım) → v0.5.0.

## Faz 5 — Yansıma ve odak (v0.6.0)

- [ ] Günlük ve notlar (M16): Türkçe arama, fotoğraflar, istemler, akşam check-in bağlantısı.
- [ ] Hedefler (M17): türler, otomatik ilerleme.
- [ ] Pomodoro (M18 + X13): zaman damgalı sayaç, Wake Lock, göreve bağlama, odak sesleri.
- [ ] Haftalık yansıma (X11).
- [ ] Faz kapısı → v0.6.0.

## Faz 6 — Analiz ve öneri (v0.7.0)

- [ ] İstatistik kütüphanesi + referans testleri; analiz worker'ı; H1–H8; `insightsCache`.
- [ ] Tam grafikler (M20), yıllık ısı haritaları (X12).
- [ ] Öneri motoru (M21) + "Bu öneri neden?" (X14) + yasak dil taraması testi.
- [ ] Doktor görüşmesi özeti (X09).
- [ ] Faz kapısı → v0.7.0.

## Faz 7 — Bildirim ve cila (v1.0.0)

- [ ] Bildirim yönetimi (M22) ekranları.
- [ ] Yedekleme tamamlama (M23): hatırlatma, şifresiz JSON/CSV dışa aktarma, geri yükleme önizlemesi.
- [ ] `web-design-guidelines` ile tam arayüz ve erişilebilirlik denetimi; bulguların giderilmesi.
- [ ] Performans denetimi.
- [ ] Web Push tasarım notu (+ kullanıcı onaylarsa prototip).
- [ ] Son cihaz testleri, doküman güncellemesi → v1.0.0.

---

## İlerleme günlüğü

| Tarih | Faz | Not |
|---|---|---|
| 2026-12-17 | Hazırlık | Geliştirme ortamı kuruldu: skill'ler, MCP'ler, Vite + PWA iskeleti, Git. |
| 2026-12-17 | Planlama | Gereksinimler 12 soruyla kesinleşti ve onaylandı; 7 planlama dokümanı yazıldı. Sıradaki: Faz 0. |
| 2026-12-17 | Faz 0 | Arayüz yeniden tasarımı (kullanıcı isteği): kadran, Başlarken, ay ızgarası, haftalık şerit, Hızlı Ekle örnekleri, profil başlığı. 95 test, lint/typecheck/kontrast temiz; açık/koyu ekran görüntüleri incelendi. |
| 2026-12-17 | Faz 0 | Repo oluşturuldu, push edildi, Pages kaynağı GitHub Actions yapıldı; CI (lint, typecheck, test + kapsam, kontrast, build, deploy) yeşil. Yayındaki sitede SW kaydı, 34 dosya önbellek, manifest/ikon/CSP ve çevrimdışı açılış Playwright ile doğrulandı; konsol hatası 0. Kalan: F0-20 iPhone doğrulamaları, F0-21 faz kapısı. |
| 2026-12-17 | Faz 0 | F0-01, F0-04…F0-19 tamam. 92 test yeşil (alan kapsamı %98), lint + yapı kuralları + typecheck + kontrast (84 çift) temiz, build 207,7 KB gzip. Playwright (iPhone 15, WebKit) duman testi: kurulum kapısı, sekmeler, modül bağımlılığı, alt panel (odak/geri hareketi/inert), yedek oluşturma (~1 sn), tümünü sil, güncelleme istemi; açık/koyu tema; konsol hatası 0. Duman testinde bulunan iki hata düzeltildi (paneli ilk çizimde inert kalması, eski parça 404 yarışı). Bekleyen: F0-02 push onayı, F0-20 cihaz doğrulamaları, F0-21 faz kapısı. |
| 2026-12-18 | Faz 0 | Tasarım 2.0 "Gün Çiçeği" (kullanıcı isteği: "banal, cıvıl cıvıl olsun") yayında (`5d04232`). Faz kapısının otomatik bölümü: CI yeşil, Playwright duman testi 17/17 + çevrimdışı (yayındaki sürüm), konsol hatası 0, 214,4 KB gzip. Bekleyen: F0-20 iPhone listesi + VoiceOver, onay, `v0.1.0`. |
| 2026-12-18 | Faz 0 | ✅ **v0.1.0.** iPhone kontrol listesi ve VoiceOver akışları kullanıcıyla geçti; faz kapısı tamam. Sıradaki: Faz 1 (onayla). |
| 2026-12-18 | Faz 1 | F1-01…F1-18 tamam (kullanıcı: "her şeyi bitir ve pushla"). Onboarding, Bugün (kadran katmanları, kartlar, akış, öne çıkan kart), Hızlı Ekle + Türkçe NLP, su/uyku/ruh hali/kafein, check-in, hatırlatma motoru, Analiz dönemleri, Profil + Kaynaklar. Kapının otomatik bölümü yeşil (213 test, 229,9 KB, 140 kontrast, duman testi, konsol 0). Bekleyen: iPhone günü + VoiceOver, onay, `v0.2.0`. |
| 2026-12-19 | Faz 2 | Kullanıcı: "koyu modu kaldır, zemin daha yoğun pembe, cıvıl cıvıl olsun, devam et". Tasarım 2.1 (tek tema, şeker pembesi, başlık bahçesi, Profil kutucukları). Faz 2: tekrar motoru, Görevler, Rutinler, Alışkanlıklar (+ zor gün), Takvim (Ay/Hafta/Gün) + Planlayıcı (sürükle-bırak), check-in adımları, hatırlatma sağlayıcıları. 294 test, 231,2 KB, kontrast 70/70. Bekleyen: iPhone kontrolleri (Faz 1 + Faz 2), onay, sürüm etiketleri. |
| 2026-12-19 | Faz 3 | Kullanıcı: "3. faza geç". Kaynaklar doğrulandı (FIGO, Wilcox, Bull; + R22 Fehring). Döngü: tahmin algoritması + 6 PRD senaryosu, kayıtlar, döngü ekranı (takvim, geçmiş, istatistik, yıllık harita), kadran bandı, takvim katmanı, Hızlı Ekle + NLP, Analiz bölümü. Bekleyen: iPhone kontrolleri (Faz 1–3), onay, sürüm etiketleri. |
