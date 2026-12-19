# Beyz Routine&Care — Mimari

| | |
|---|---|
| Sürüm | 1.0 (planlama) |
| Tarih | 17 Aralık 2026 |
| İlgili | [PRD.md](PRD.md) · [DATABASE.md](DATABASE.md) · [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |

---

## 1. Genel bakış

Statik, **yerel öncelikli (local-first)** ve **çevrimdışı öncelikli** bir tek sayfa uygulaması. Sunucu yoktur;
GitHub Pages yalnızca statik dosyaları sunar. Tüm veri cihazdaki IndexedDB'de durur.

```
┌──────────────────────────── Ana iş parçacığı ─────────────────────────────┐
│  React arayüzü (sekmeler, alt paneller, modül ekranları, kadran)          │
│        │ okuma: useLiveQuery          │ yazma: repository fonksiyonları  │
│        ▼                              ▼                                   │
│  Alan mantığı (saf TS fonksiyonları: döngü tahmini, uyku, su hedefi,      │
│  kafein, seriler, tekrar kuralları, doğal dil ayrıştırıcı)               │
│        │                                                                  │
│        ▼                                                                  │
│  Veri katmanı: Dexie 4 (tablolar, şema sürümleri, göçler)                 │
└────────┬──────────────────────────────────────────────┬──────────────────┘
         │                                              │
         ▼                                              ▼
   IndexedDB (cihaz)                         Analiz Web Worker'ı
                                             (metrik serileri, istatistik,
                                              ilişki sonuçları → önbellek)

Service Worker (vite-plugin-pwa / Workbox): uygulama kabuğunu önbelleğe alır,
çevrimdışı açılışı sağlar, yeni sürümü haber verir. Kullanıcı verisine dokunmaz.
```

## 2. Teknoloji yığını

Sürümler 17 Aralık 2026 itibarıyla npm'deki son kararlı sürümlerdir. Faz 0'da `package.json`'a tam sürümle
(`^` olmadan, kritik paketlerde) yazılır.

| Katman | Paket | Sürüm | Not |
|---|---|---|---|
| UI | `react`, `react-dom` | 19.3 | |
| Dil | `typescript` | 7.0 | Yeni native derleyici; `tsc -b` mevcut iskelette çalışıyor |
| Derleme | `vite` | 8.4 | `@vitejs/plugin-react` 6.3 |
| Stil | `tailwindcss`, `@tailwindcss/vite` | 4.3 | CSS-öncelikli yapılandırma (`@theme`) |
| Veri | `dexie`, `dexie-react-hooks` | 4.4 / 4.4 | `useLiveQuery` ile reaktif okuma |
| UI durumu | `zustand` | 5.1 | Yalnızca geçici arayüz durumu |
| Yönlendirme | `react-router` | 8.5 | `createHashRouter` (paket incelenerek doğrulandı); Node ≥ 22.22 ister |
| Grafik | `recharts` | 3.11.3 | Yalnızca `src/design/charts` içe aktarır; grafik bileşeni tembel (`TimeSeriesChart`), çerçeve ve tablo Recharts'sız (F1-01) |
| Hareket | `motion` | 15.0 | `motion/react`; `LazyMotion` + `domAnimation` ile küçük paket |
| İkon | `lucide-react` | 1.94 | Tekil içe aktarım |
| Tarih | `date-fns` | 4.4 | ISO hafta vb. hesaplar. **Görüntüleme biçimi `Intl.DateTimeFormat('tr-TR')`** ile (aynı Türkçe çıktı, `format` ~10 KB'lık paket yükü getirmez — Faz 0 kararı) |
| Sürükle-bırak | `@dnd-kit/react` + `@dnd-kit/dom` | 0.5.4 / 0.5.4 | Yeni resmi API (eski `@dnd-kit/core` 2024'ten beri güncellenmiyor). 1.0 öncesi olduğu için **tam sürüm sabitlenir** ve yalnızca `src/design/sortable` (`SortableList`, `SortableItem`) içe aktarır. `@dnd-kit/dom` Türkçe ekran okuyucu duyuruları (`Accessibility.configure`) için doğrudan bağımlılık |
| PWA | `vite-plugin-pwa`, `@vite-pwa/assets-generator` | 2.0 / 2.0 | `generateSW`; Web Push gelince `injectManifest` |
| Çeviri | `i18next`, `react-i18next` | 27 / 18 | Türkçe; modül bazında ad alanları |
| Test | `vitest`, `fake-indexeddb`, `@testing-library/react` | 5.1 / 6.2 / 16.3 | |
| E2E | Playwright MCP (etkileşimli), `@playwright/test` 1.66 (isteğe bağlı betikli) | | iPhone 15 + WebKit |
| Yazı tipi yedekleri | `@fontsource-variable/nunito`, `@fontsource-variable/literata` | 5.x | Faz 0'da paket adları doğrulanır |

## 3. Temel ilkeler

1. **Tek doğruluk kaynağı Dexie'dir.** Kalıcı veri asla Zustand'da veya bileşen durumunda çoğaltılmaz.
2. **Alan mantığı saftır.** Hesaplamalar (döngü tahmini, uyku süresi, su hedefi, kafein, seriler, tekrar kuralları,
   istatistik) React ve Dexie'den bağımsız, test edilebilir fonksiyonlardır.
3. **Modüller yalıtılmıştır.** Bir modül başka bir modülün tablolarına doğrudan yazmaz; modüller arası etkileşim
   tanımlı sözleşmelerle olur (ör. rutin adımı → `water.addLog` eylemi).
4. **Kapalı modül = yüklenmeyen kod.** Kayıt defteri yalnızca meta veri içerir; ekranlar ve ağır parçalar tembel yüklenir.
5. **Ağ yok.** Çalışma anında yalnızca aynı kaynaktan Service Worker güncellemesi.
6. **Dürüst platform davranışı.** iOS'un yapamadığı şey (kapalıyken bildirim) taklit edilmez.

## 4. Klasör yapısı

```
src/
  app/                    Uygulama girişi, sağlayıcılar, yönlendirici, kabuk (sekme çubuğu, alt panel yöneticisi),
                          kurulum kapısı, hata sınırları
  core/
    db/                   Dexie örneği, şema sürümleri, göçler, ortak alanlar, repository yardımcıları
    time/                 dayKey, gün sınırı, saat dilimi, tekrar kuralları
    i18n/                 i18next kurulumu, tr çekirdek metinleri, biçimlendirme, Türkçe büyük/küçük harf yardımcıları
    modules/              Modül tipleri, kayıt defteri, etkin modüller
    reminders/            Uygulama içi hatırlatma motoru (+ gelecekteki push bağdaştırıcısı arayüzü)
    dayflags/             Zor gün / hasta / izinli işaretleri (X10; Bugün ve alışkanlıklar ortak kullanır)
    analytics/            Metrik sözleşmeleri, istatistik fonksiyonları, hipotez tanımları, worker
    recommendations/      Kural motoru ve kurallar
    nlp/                  Doğal dil ayrıştırıcı
    backup/               Dışa/içe aktarma, şifreleme, sıkıştırma, tümünü silme
    pwa/                  SW kaydı, güncelleme istemi, kalıcı depolama, standalone algılama
  design/
    tokens.css            Renk, tipografi, boşluk, yarıçap, hareket token'ları (Tailwind @theme)
    components/           Button, Sheet, ListGroup, ListRow, SwipeRow, ProgressRing, ScalePicker, Toast…
    dial/                 Ritim Kadranı (Gün Çiçeği) ve katmanları
    charts/               Recharts sarmalayıcıları (tembel)
  features/               Modüller arası özellikler
    today/  calendar/  quick-add/  insights/  profile/  onboarding/  checkin/  timeline/
    weekly-review/  doctor-report/  install-guide/
  modules/
    water/ sleep/ cycle/ mood/ caffeine/ tasks/ routines/ habits/ planner/
    body/ meds/ exercise/ nutrition/ journal/ goals/ focus/
      index.ts            ModuleDefinition (yalnızca meta veri)
      light.ts            Bugün entegrasyonları: widget'lar, hızlı eylemler, kadran katmanı, NLP eşleştiricileri
      routes.tsx          Ekranlar (tembel)
      domain/             Saf mantık + testler
      data/               Tablo tipleri + repository
      ui/                 Bileşenler, paneller, widget'lar
      i18n/tr.json        Modül metinleri
  test/                   Ortak fikstürler, zaman ve veritabanı yardımcıları
```

**Bağımlılık kuralları:** `modules/*` → `core/*`, `design/*` kullanabilir; birbirini **doğrudan içe aktaramaz**
(yalnızca `core/modules` üzerinden tanımlı eylemler). `core/*` hiçbir `modules/*` veya `features/*` dosyasını içe aktarmaz.
Faz 0'da lint kuralıyla denetlenir.

**Planlayıcı sürüklemesi (F2):** gün ızgarası ve hafta şeritleri dnd-kit kullanmaz; 15 dakikaya yapışan zaman ızgarası ve
saatsiz görev tepsisi `features/calendar/usePressDrag.ts` (250 ms basılı tutma + 5 px tolerans, sürüklerken sayfa kaydırmasını
durduran pasif olmayan `touchmove`, kenarda kendiliğinden kaydırma) ve saf geometri `features/calendar/planner.ts` (+ test)
ile çalışır. dnd-kit liste sıralamasında (kart düzenleme) kalır.

**Ağır kütüphanelerin tek evi (F1-01):** `recharts` yalnızca `src/design/charts/`, `@dnd-kit/*` yalnızca `src/design/sortable/`
içinde içe aktarılır (`check-structure.mjs` kural 6). Bu klasörler de yalnızca tembel yüklenen koddan kullanılır;
derlemeden sonra `npm run check:bundle` ilk sayfa JS'inde bu kütüphanelerin izini arar ve bütçeyi ölçer (CI adımı).

## 5. Modül sistemi

```ts
// core/modules/types.ts (özet; kaynak gerçeği dosyanın kendisi)
export interface ModuleDefinition {
  id: ModuleId;                        // 'water' | 'sleep' | 'cycle' | ...
  code: string;                        // PRD izlenebilirliği (M07…)
  family: ColorFamily;                 // 'sky' | 'lavender' | 'sage' | 'rose' | 'sand' | 'sun' | 'neutral'
  group: ModuleGroup; icon: ModuleIconName; phase: number;
  dependsOn?: ModuleId[];              // ör. planner → ['tasks']
  tables: TableName[];                 // yedekleme ve "modül verisini sil" için
}

export interface ModuleLight {          // modules/<id>/light.ts — etkinse açılışta yüklenir (küçük)
  widgets?: WidgetDefinition[];        // S / M / L boyutları, bileşenleri tembel
  quickActions?: QuickAction[];        // Hızlı Ekle düğmeleri (yazar + geri al döndürür)
  nlpMatchers?: NlpMatcher[];          // doğal dil eşleştiricileri (eşzamanlı)
  dial?: (ctx) => Promise<DialLayerData>;           // kadran katmanı: uyku, işaretler, su, erişilebilir cümle
  timeline?: (ctx) => Promise<TimelineItem[]>;      // zaman çizelgesi öğeleri (sil + düzenle)
  agenda?: (ctx, from, to) => Promise<AgendaItem[]>; // takvimin hafta/gün görünümü ve planlayıcı blokları (F2)
  calendarDays?: (ctx, from, to) => Promise<Set<DayKey>>; // ay görünümü katman noktaları (F2)
  metrics?: Record<string, MetricDefinition>;       // alışkanlığın bağlanabileceği günlük sayılar (F2: su ml/%, uyku dk)
  dayMarks?: (ctx, from, to) => Promise<Map<DayKey, DayMark>>; // ay görünümünde döngü renk dili (F3; nokta yerine)
  // dial() DialLayerData.cycle: CycleBand — kadranın dış döngü bandı (F3)
  reminders?: (ctx) => Promise<ReminderOccurrence[]>; // hatırlatma oluşumları
  checkinSteps?: CheckinStep[];        // sabah/akşam check-in adımları (tembel bileşen)
  sheets?: Record<string, LazyComponent<ModuleSheetProps>>; // openModuleSheet ile açılan paneller
  insights?: LazyComponent<InsightsProps>;          // Analiz sekmesindeki grafik (dönemli)
  setup?: LazyComponent<{}>;           // onboarding "Modül kurulumu" adımındaki bölüm (PRD M01 adım 8)
  actions?: Record<string, ModuleAction>; // modüller arası eylemler: { run(payload) → kayıt id, revert?(id) } (F2)
}
```

- **Kayıt defteri** (`core/modules/registry.ts`) tüm `ModuleDefinition`'ları statik içerir (birkaç KB).
- **Etkin modüller** `modules` tablosundan okunur. Açılışta yalnızca etkin modüllerin ışığı yüklenir (paralel):
  yükleyiciler `app/ModuleLights.tsx`'tedir (modül koduna dokunabilen tek katman); özellikler ışıklara
  `useModuleLights()` bağlamıyla ulaşır. Sağlayıcılar düz `async` fonksiyonlardır; `useLiveQuery` içinde çağrılır ve
  içlerindeki her Dexie sorgusu izlenir (canlı sorgu salt okunurdur: sağlayıcı yazmaz, tohumlama dışarıda yapılır).
- Modül ekranları `modules/<id>/routes.tsx`'ten tembel yüklenir (`#/m/<id>/*`).
- **Metrik sağlayıcılar** (`metrics.ts`) yalnızca analiz worker'ında yüklenir.
- Bir modül kapatılınca verisi **silinmez**, yalnızca gizlenir. "Modül verisini sil" ayrı ve onaylı bir eylemdir.
- `dependsOn` kuralı: planlayıcı açılırsa görevler de açılır; görevler kapatılmak istenirse planlayıcının da kapanacağı söylenir.

## 6. Yönlendirme

GitHub Pages SPA geri dönüşünü desteklemediği için **hash tabanlı** yönlendirme (`createHashRouter`). Standalone modda
adres çubuğu olmadığından dezavantajı yoktur.

| Yol | Ekran |
|---|---|
| `#/` | Bugün |
| `#/calendar?view=month\|week\|day&date=YYYY-MM-DD` | Takvim + planlayıcı |
| `#/insights`, `#/insights/:hypothesisId`, `#/insights/weekly/:weekKey`, `#/insights/report` | Analiz, ilişki ayrıntısı, haftalık yansıma, doktor özeti |
| `#/profile`, `#/profile/me`, `#/profile/modules`, `#/profile/reminders`, `#/profile/data`, `#/profile/sources`, `#/profile/about` | Profil (Görünüm ekranı tasarım 2.1'de kaldırıldı: tek tema) |
| `#/m/:moduleId/*` | Modül ekranları (tembel); `#/m/planner` takvimin gün görünümüne yönlenir |
| `#/onboarding/*` | Onboarding |
| `#/install` | Kurulum rehberi (tarayıcıda açıldığında) |

- **Alt paneller** URL'de değil, Zustand panel yığınındadır. Açılırken `history.pushState` ile bir durum eklenir (React
  Router'ın `idx/key/usr` durumu korunur); Android geri tuşu / tarayıcı geri hareketi paneli kapatır. Panel yığını
  `#root`'u senkron olarak `inert` yapar, böylece kapanınca odak tetikleyiciye aynı anda döner.
- Hızlı Ekle bir rota değildir; `#/?add=water` gibi bir sorgu parametresi ileride derin bağlantı için açılışta paneli açar.

## 7. Durum yönetimi

| Durum türü | Yer | Örnek |
|---|---|---|
| Kalıcı kullanıcı verisi | Dexie + `useLiveQuery` | Su kayıtları, görevler, döngü |
| Ayarlar | Dexie `settings` + bellek içi seçici | Gün başlangıcı, birimler |
| Geçici arayüz durumu | Zustand | Panel yığını, düzenleme modu, toast kuyruğu, NLP önizlemesi |
| Çalışan zamanlayıcı | Dexie (`focusSessions`) + Zustand görünümü | Pomodoro (zaman damgası tabanlı) |

`useLiveQuery` sorguları dar tutulur (ör. yalnızca bugünün `dayKey`'i); büyük listeler sayfalanır.

## 8. Veri katmanı

- Tek Dexie veritabanı: `beyz-routine-care`. Şema ve tablolar: [DATABASE.md](DATABASE.md).
- **Repository fonksiyonları** (`modules/*/data/repo.ts`): doğrulama + yazma + yan etkiler (ör. ilaç alınınca stok düşer)
  tek Dexie işleminde (`db.transaction('rw', …)`).
- **Ortak alanlar** Dexie `creating` / `updating` kancalarıyla otomatik: `createdAt`, `updatedAt`; silme yumuşaktır
  (`deletedAt`). Yumuşak silinmiş kayıtlar 30 gün sonra temizlenir.
- **Göçler:** her şema sürümü `db.version(n).stores(...).upgrade(...)`; her göç fikstür veritabanıyla test edilir.
  Kullanıcı verisini silen göç yazılmaz.
- **Kota hatası** (`QuotaExceededError`): kullanıcıya "Depolama alanı doldu" mesajı ve fotoğrafları azaltma / yedekleme
  yönlendirmesi.

## 9. Zaman ve tarih

- Her zamanlı kayıt: `at` (epoch ms), `tzOffset` (dakika) ve **`dayKey`** (`YYYY-MM-DD`, kullanıcının gün başlangıcına
  göre). `dayKey` yalnızca `core/time` içindeki `toDayKey()` ile üretilir.
- **Gün başlangıcı** varsayılan 04:00: 03:30'daki kayıt önceki güne aittir.
- **Uyku** uyanılan güne atanır; gündüz uykusu kendi gününe.
- Saat dilimi `Intl.DateTimeFormat().resolvedOptions().timeZone`. Türkiye'de yaz saati yok, ama seyahat için
  `tzOffset` saklanır ve hesaplar mutlak zaman damgasıyla yapılır.
- Hafta Pazartesi başlar (`weekStartsOn: 1`); hafta anahtarı ISO hafta (`2026-W51`).
- **Tekrar kuralları** (`core/time/recurrence.ts`): her gün, haftanın günleri, ayın günü (kısa aylarda son güne
  sabitlenir), yıllık, her N günde, tamamlandıktan N gün sonra, döngüsel (X gün açık / Y gün kapalı). Kendi küçük
  motorumuz; tam RRULE desteği gerekmez.
- Gece yarısını aşan zaman ortalamaları (uyku orta noktası) **dairesel istatistikle** hesaplanır.

## 10. Alan mantığı (saf fonksiyonlar)

| Fonksiyon | Modül | Test zorunluluğu |
|---|---|---|
| `computeWaterGoal(profile, day)` → toplam + döküm + kaynaklar | water | Tüm cinsiyet/durum/egzersiz kombinasyonları |
| `sleepDuration(session)`, `attributeSleepDay()`, `sleepRegularity()`, `socialJetlag()` | sleep | Gece yarısı, uyanıklık, çakışma |
| `predictCycle({ periods, config, today, age, pregnant })` → sonraki regl (en olası + aralık), ovülasyon, pencere, faz, düzensizlik, nazik not; `dayMark`, `symptomDays` | cycle | PRD M09'daki 6 senaryo + kurallar (`modules/cycle/domain`) |
| `caffeineRemaining(logs, t, halfLife)`, `caffeineCutoff(bedtime)` | caffeine | PRD M13 örneği |
| `habitPeriods()`, `streak()`, `consistency()` (zor gün ve izin günü dahil) | habits | Tüm sıklık türleri |
| `nextOccurrence(rule, from)` | core/time | Ay sonu, artık yıl, döngüsel |
| `trendWeight(series, α=0.1)` | body | Eksik günler |
| `exerciseEquivalentMinutes()` | exercise | Yoğunluk eşdeğeri |
| `medAdherence()`, `stockDaysLeft()` | meds | Gerektiğinde ilaçlar, döngüsel program |
| `parseQuickAdd(text, now, context)` | core/nlp | ≥ 40 örnek cümle |
| `spearman()`, `permutationP()`, `benjaminiHochberg()` | core/analytics | Referans değerlerle |

Alan klasörlerinde satır kapsaması hedefi **≥ %90**.

## 11. Analiz motoru

- **Worker:** `core/analytics/worker.ts`; Vite `new Worker(new URL(...), { type: 'module' })`. Worker Dexie'yi kendisi açar
  (IndexedDB worker'da kullanılabilir; Faz 6'da iOS'ta doğrulanır).
- **Akış:** etkin modüllerin `metrics.ts` sağlayıcıları günlük seriler üretir → hipotez tanımları (H1–H8, [PRD.md](PRD.md) §8)
  eşleştirmeyi yapar → istatistik → sonuçlar `insightsCache` tablosuna yazılır.
- **Ne zaman:** günde bir kez ilk açılışta + ilgili veri değiştikten 30 sn sonra (debounce) + kullanıcı Analiz'i açınca
  önbellek bayatsa.
- **İstatistik:** Spearman ρ (bağlar için ortalama sıra), permütasyon p değeri (2.000 permütasyon, tohumlu rastgele sayı
  üreteci → deterministik), Benjamini–Hochberg q değeri, grup farkları için ortalama farkı + örneklem sayıları.
- **Eşikler** tek dosyada (`core/analytics/thresholds.ts`): minimum veri, "olası" (|ρ| ≥ 0,3, q < 0,10),
  "belirgin" (|ρ| ≥ 0,5, q < 0,05).
- Sonuç metinleri yalnızca ilişki dilinde üretilir; şablonlar çeviri dosyalarındadır.

## 12. Öneri motoru

```ts
// core/recommendations/types.ts (taslak)
interface RecommendationRule {
  id: string;
  modules: ModuleId[];                 // hepsi etkin değilse kural çalışmaz
  category: 'info' | 'reminder' | 'celebration' | 'support';
  minData?: DataRequirement;
  cooldownDays: number;
  priority: number;
  evaluate(facts: Facts): RuleResult | null;   // saf fonksiyon
  messageKey: string; explanationKey: string; sourceIds: string[];
}
```

- `Facts`: bugünün özetleri + son analiz sonuçları (önbellekten). Kurallar saf fonksiyondur ve tek tek test edilir.
- Değerlendirme: açılışta, check-in sonrasında ve analiz yenilenince. Aynı anda en fazla 2 öneri gösterilir.
- Durum: `recommendationStates` (son gösterim, kapatılma, "bir daha gösterme").
- Yasak içerik denetimi: kural metinleri teşhis/tedavi sözcükleri için birim testinde taranır.

## 13. Hatırlatma motoru (uygulama içi)

- Modüllerin `ReminderProvider`'ları `[şimdi − 24 sa, şimdi + 24 sa]` penceresi için **oluşumlar** üretir:
  `{ occurrenceId, moduleId, refId, scheduledAt, titleKey, sensitive }`.
- Motor şu anlarda çalışır: açılış, `visibilitychange` → görünür, uygulama açıkken dakikada bir, ilgili veri değişince.
- **Zamanı gelen** (son 15 dk) ve sessiz saatte olmayan → üst bant + Bugün kartı. **Daha eski** → "Kaçırılanlar" listesi.
  Kullanıcı yanıtlayana kadar otomatik "yapılmadı" yazılmaz.
- Durum: `reminderStates` (gösterildi / yapıldı / kapatıldı / ertelendi — ertelemede `snoozeUntil`).
- **Gelecek:** `PushScheduler` arayüzü (`syncSchedule(occurrences)`) şimdilik boş uygulama; Web Push geldiğinde §24'teki
  sunucuya yalnızca saat ve genel metin gönderir.

## 14. Doğal dil ayrıştırıcı

Akış: **normalleştir** (Türkçe küçük harf, kesme işaretli ekleri ayır: `10'da` → `10` + `da`) → **belirteçlere ayır** →
**eşleştiriciler** (öncelik sırasıyla: uyku aralığı, ölçüm, su, kafein, ruh hali, tarih/saatli görev) → **sonuç**
(`type`, `fields`, `confidence`, eşleşen metin aralıkları) → **önizleme çipleri** → kullanıcı onayı.

- Eşleştiriciler modüllerin `light.ts` dosyalarından gelir; kapalı modülün eşleştiricisi yoktur.
- Tarih ifadeleri: bugün, yarın, öbür gün, hafta günleri (+ `pazartesiye`, `cumaya` ekleri), `12 ocak`, `2 saat sonra`,
  `öğlen`, `akşam`, `saat 9'da`.
- Güven düşükse varsayılan görev olur ve tür değiştirme çipi öne çıkar.

## 15. PWA ve çevrimdışı

- **vite-plugin-pwa** `generateSW`, `registerType: 'prompt'` (Faz 0'da mevcut `autoUpdate` ayarından değiştirilir):
  yeni sürüm hazır olunca "Yenile" bildirimi; kullanıcı veri girerken sayfa kendiliğinden yenilenmez.
- Önbellek: tüm uygulama kabuğu ve tembel parçalar önceden önbelleğe alınır (`globPatterns`); yazı tipi yedekleri dahil.
  Çalışma anı ağ önbelleği gerekmez (dış istek yok). `navigateFallback: index.html`.
- **Manifest:** `name: "Beyz Routine&Care"`, `short_name: "Beyz Care"`, `display: standalone`, `lang: tr`,
  `start_url` ve `scope` = `BASE_URL`; `apple-mobile-web-app-title: "Beyz Care"`. İkonlar `pwa-assets.config.ts` ile üretilir.
- **Kurulum kapısı:** `navigator.standalone === true` veya `matchMedia('(display-mode: standalone)')`. iOS tarayıcı
  modunda `#/install` gösterilir (bkz. [PRD.md](PRD.md) §6.1). iOS 26'da ana ekrana eklenen site varsayılan olarak
  web uygulaması gibi açılır.
- **Kalıcı depolama:** onboarding sonunda `navigator.storage.persist()`; sonuç ve `storage.estimate()` Profil → Veri'de.
  Onboarding yalnızca ana ekran uygulamasında (veya iOS dışı tarayıcıda) ve hiç modül kaydı olmayan yeni kurulumda
  açılır; v0.1.0'dan gelen mevcut kurulum onboarding'i görmeden tamamlanmış sayılır (her alan Profil'den düzenlenir).
- **Eski parça kurtarma:** dağıtım sonrası eski sürümde açık bir sayfa, yeni SW'nin sildiği tembel parçayı isterse
  `vite:preloadError` ile **bir kez** yeniden yüklenir (10 sn döngü koruması). Faz 0 duman testinde gözlendi.
- **iOS notları:** standalone modda geri düğmesi yok (her alt sayfada uygulama içi geri); `100dvh`; klavye için
  `visualViewport`; Wake Lock iOS 18.4+.

## 16. Yedekleme ve şifreleme

**Dışa aktarma:**

1. Tüm kullanıcı tabloları okunur (önbellek ve hata günlüğü hariç). Fotoğraflar isteğe bağlı dahil edilir
   ("Fotoğrafları dahil et" anahtarı; büyük yedeklerde uyarı).
2. JSON → `TextEncoder` → `CompressionStream('gzip')`.
3. `salt` = 16 rastgele bayt; anahtar = PBKDF2-HMAC-SHA256, **600.000** yineleme → AES-GCM 256 (dışa aktarılamaz anahtar).
4. `iv` = 12 rastgele bayt; AES-GCM şifreleme; zarf başlığı ek doğrulanmış veri (AAD) olarak bağlanır.
5. Zarf (dosya `beyz-care-yedek-YYYY-MM-DD.json`):

```json
{
  "format": "beyz-routine-care-backup",
  "formatVersion": 1,
  "appVersion": "1.0.0",
  "schemaVersion": 1,
  "createdAt": "2026-12-17T20:15:00+03:00",
  "kdf": { "name": "PBKDF2", "hash": "SHA-256", "iterations": 600000, "salt": "<base64>" },
  "cipher": { "name": "AES-GCM", "iv": "<base64>", "tagLength": 128 },
  "compression": "gzip",
  "payload": "<base64>"
}
```

Kayıt sayıları ve diğer meta veriler yalnızca şifreli içeriktedir.

6. Paylaşım: `navigator.canShare({ files })` → `navigator.share()` (Dosyalara Kaydet / AirDrop); yoksa indirme bağlantısı.

**Geri yükleme:** zarfı doğrula → anahtar türet → çöz (hata: "Parola yanlış veya dosya bozuk") → aç → şema sürümüne göre
**yedek göçleri** (saf fonksiyonlar) → tek işlemde tüm tabloları temizle ve yaz → yeniden başlat. Öncesinde mevcut veri için
yedek almayı önerir.

**Tümünü sil:** veritabanını kapat → `Dexie.delete()` → yerel ayar aynalarını temizle → onboarding'e dön. Uygulama kabuğu
önbelleği kullanıcı verisi olmadığından kalır.

Üçüncü taraf kripto kütüphanesi kullanılmaz; yalnızca Web Crypto API.

## 17. Güvenlik ve gizlilik

- Üretim derlemesinde `index.html`'e İçerik Güvenlik Politikası (meta):
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self';
  connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; base-uri 'self'; form-action 'none'; object-src 'none'`.
  (Satır içi stil, hareket kütüphanesinin `style` öznitelikleri için gerekir. Geliştirme sunucusunda uygulanmaz.)
- Satır içi betik yok. `eval` yok.
- Bağımlılıklar az ve sabit sürümlü; `npm audit` her fazda.
- Hata kaydı yalnızca cihazda (`errorLog`, en fazla 200 kayıt).

## 18. Uluslararasılaştırma

- `i18next` (`lng: 'tr'`, `fallbackLng: 'tr'`); çekirdek metinler pakete gömülü, modül metinleri modülün `light` parçasıyla
  `addResourceBundle` ile eklenir.
- Anahtarlar TypeScript ile tiplenir (yanlış anahtar derleme hatası verir). Modülün `i18n/types.d.ts` artırımı
  `i18n/index.ts` içinde `import type {} from './types.d.ts'` ile açıkça içe aktarılır: TS 7 bu Windows/OneDrive
  klasöründe tek başına duran `.d.ts` dosyalarını `include` ile her zaman bulmuyor (CI'da Linux'ta sorun yoktu).
- Biçimlendirme `core/i18n/format.ts`: sayı (`Intl.NumberFormat('tr-TR')`), tarih (`Intl.DateTimeFormat('tr-TR')`),
  süre (`7 sa 30 dk`), hacim (`1.250 ml`, `1,2 L`). Birim ekleri çeviri dosyasından gelir (`Intl` `l` ve `sa.` yazar).
- Türkçe yardımcılar: `trLower`, `trUpper`, `normalizeForSearch` (`İ/ı/ç/ğ/ö/ş/ü` katlama).
- Kodda düz kullanıcı metni yazılmaz (lint kuralı); mantıksal CSS özellikleri (`ms-*`, `me-*`).

## 19. Performans

| Bütçe | Hedef |
|---|---|
| İlk sayfa JS (gzip) | ≤ 250 KB (React, router, Dexie, i18next, Motion çekirdeği, Bugün) |
| Recharts | Yalnızca grafik içeren ekranlarda tembel parça |
| `@dnd-kit/react` | Yalnızca kart düzenleme modunda tembel parça (planlayıcı kendi işaretçi mantığını kullanır) |
| Denetim | `npm run check:bundle` (CI'da build sonrası): giriş modülü + modulepreload dosyaları ≤ 250 kB gzip; Recharts / dnd-kit işaretleri yoksa geçer. Ölçüm zlib varsayılanı, kB = 1000 bayt (Vite raporundan ~%1 düşük) |
| Önbellekten ilk çizim | < 1 sn |
| Kayıt tepkisi | < 100 ms |

- `vercel-react-best-practices` istemci kuralları: tembel parçaları paralel yükle, kadran katmanlarını `memo`'la,
  arama için `useDeferredValue`, ağır filtrelerde `startTransition`, ikonları tekil içe aktar, 200'den uzun listelerde
  sanallaştırma veya `content-visibility`.
- Fotoğraflar yüklenirken cihazda yeniden boyutlandırılır (uzun kenar 1280 px, JPEG).
- **Geliştirici galerisi:** `#/dev` yalnızca `npm run dev`'de vardır (`import.meta.env.DEV`); paylaşılan bileşenler örnek
  veriyle gerçek tarayıcıda görülür. Üretim derlemesinde rota ve parçası yoktur.

## 20. Hata yönetimi

- Her rota ve her modül ekranı kendi hata sınırına sahiptir; bir modülün çökmesi diğerlerini etkilemez.
- `window.onerror` ve `unhandledrejection` → `errorLog`. Profil → Hakkında'dan görüntülenebilir/silinebilir.
- Kullanıcı mesajları [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) §10'daki kurala uyar.

## 21. Test stratejisi

| Katman | Araç | Kapsam |
|---|---|---|
| Alan mantığı | Vitest (node ortamı) | Tüm saf fonksiyonlar; `TZ=Europe/Istanbul`, sahte zamanlayıcılar |
| Veri | Vitest + `fake-indexeddb` | Repository'ler, göçler, yedek → sil → geri yükle döngüsü |
| Bileşen | Vitest + jsdom + Testing Library | Kritik bileşenler (ölçek seçici, alt panel, kadran erişilebilirlik etiketi) |
| Arayüz duman testi | Playwright MCP (iPhone 15, WebKit, 393×659) | Her faz sonunda akış listesi + ekran görüntüsü + konsol hatası = 0 |
| Betikli E2E (isteğe bağlı) | `@playwright/test` WebKit | Onboarding, Hızlı Ekle, yedek döngüsü |
| Gerçek cihaz | iPhone (iOS 26) | Faz kontrol listesi ([TASKS.md](TASKS.md)) |

Playwright WebKit gerçek iOS Safari değildir: standalone mod, ana ekrana ekleme ve iOS depolama davranışı yalnızca gerçek
cihazda doğrulanır.

## 22. Derleme ve dağıtım

- Repo: `beyz-routine-care` (Faz 0'da oluşturulur), Pages kaynağı **GitHub Actions**.
- İş akışı `.github/workflows/deploy.yml`: `main`'e push (ve PR'larda yalnızca doğrulama) → Node 24 → `npm ci` →
  `npm run lint` (oxlint + yapı kuralları) → `npm run typecheck` → `npm test -- --run --coverage` (alan klasörleri ≥ %90)
  → `npm run check:contrast` → `BASE_PATH=/<repo>/ npm run build` → Pages yapıtını yükle → dağıt.
  Eylemler: checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5 (Aralık 2026).
- Hash yönlendirme nedeniyle `404.html` kopyasına gerek yoktur.
- Sürüm numarası `package.json`'dan derlemeye enjekte edilir; Profil → Hakkında'da görünür.

## 23. Geliştirme ortamı

- Windows'ta klasör yolundaki `&`, npm'in varsayılan `cmd.exe` kabuğunu bozar; gitignore'lu `.npmrc` kabuğu Git Bash yapar.
  CI (Linux) etkilenmez.
- Git Bash'te `BASE_PATH` verirken `MSYS_NO_PATHCONV=1`.
- Planlanan betikler: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:watch`, `check:contrast`, `e2e`.
- Context7 ve Playwright MCP sunucuları proje kapsamında (`.mcp.json`); kodlamaya başlamadan önce Claude Code yeniden
  başlatılıp onaylanmalıdır.

## 24. Gelecek: Web Push mimarisi (MVP ve 1.0 dışı)

```
iPhone PWA ── PushManager.subscribe(VAPID) ──► abonelik
     │  POST /schedule { subscription, items: [{ id, time: "08:00", days: [1..7], tz }], text: "Bir hatırlatman var" }
     ▼
Cloudflare Worker (ücretsiz katman) ── KV/D1: abonelik + saatler
     │  Cron (5 dk) → zamanı gelenler
     ▼
Web Push (RFC 8291/8292) — iOS 18.4+ için Declarative Web Push yükü, diğerleri için SW `push` işleyicisi
```

- Sunucu **yalnızca** abonelik uç noktasını, saatleri ve genel metni bilir; sağlık verisi, ilaç adı veya içerik yoktur.
- vite-plugin-pwa `injectManifest` moduna geçilir (SW'de `push` ve `notificationclick`).
- Kullanıcı aboneliği tek dokunuşla siler; sunucu kaydı da silinir.
- Bu aşama ayrı bir onayla başlatılır (harici hizmet hesabı gerektirir).

## 25. Mimari karar kayıtları

| # | Karar | Alternatifler | Gerekçe |
|---|---|---|---|
| ADR-01 | Dexie tek doğruluk kaynağı, `useLiveQuery` | Zustand persist, Redux | Reaktif, sorgulanabilir, büyük veride localStorage sınırı yok |
| ADR-02 | Hash yönlendirme | Tarayıcı geçmişi + 404.html kopyası | GitHub Pages'te en sağlam; standalone'da görünmez |
| ADR-03 | Meta veri kayıt defteri + tembel modüller | Tek paket | "Kullanmadığın modül yer kaplamasın" gereksinimi |
| ADR-04 | Zustand yalnızca geçici durum | Her şey Zustand'da | Veri çoğaltma ve senkron sorunlarını önler |
| ADR-05 | `@dnd-kit/react` (sabit sürüm + sarmalayıcı) | `@dnd-kit/core` (eski) | Eski API 2024'ten beri güncellenmiyor; yeni API Pointer Events ile dokunmatikte daha iyi |
| ADR-06 | Analiz worker'da, önceden tanımlı hipotezler | Tüm çiftleri tarama | Sahte bulgu riskini ve ana iş parçacığı yükünü azaltır |
| ADR-07 | i18next | FormatJS, Lingui | Olgun, Vite eklentisi gerektirmez, ad alanı ile tembel yükleme |
| ADR-08 | `generateSW` + `prompt` güncelleme | `autoUpdate` | Veri girerken beklenmedik yenilemeyi önler |
| ADR-09 | Web Crypto (PBKDF2 600k + AES-GCM) | Üçüncü taraf kütüphane, Argon2 (WASM) | Ek bağımlılık yok; OWASP önerisi |
| ADR-10 | Sistem yazı tipleri + gömülü yedekler | Özel web yazı tipi | En native his, sıfır indirme (Apple), gizlilik |
| ADR-11 | `at` (epoch ms) + `tzOffset` + `dayKey` | ISO metin | Hızlı indeksleme, gün sınırı ve seyahat doğruluğu |
| ADR-12 | Uygulama kilidi yok | PIN, Face ID | Kullanıcı kararı; iPhone kilidi yeterli |
| ADR-13 | Sunucusuz bildirim (uygulama içi), push ertelendi | Baştan Web Push | Kullanıcı kararı; dürüst arayüz |
