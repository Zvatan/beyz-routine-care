# Beyz Routine&Care — Veritabanı

| | |
|---|---|
| Sürüm | Şema v1 (planlama) |
| Tarih | 17 Aralık 2026 |
| Motor | IndexedDB, Dexie 4.4 |
| Veritabanı adı | `beyz-routine-care` |
| İlgili | [ARCHITECTURE.md](ARCHITECTURE.md) §8–9, §16 |

---

## 1. Kurallar

1. **Birincil anahtar** her tabloda `id` (string, `crypto.randomUUID()`); tekil kayıtlarda sabit kimlik (`'settings'`,
   `'profile'`). Tek istisna `errorLog` (otomatik artan `seq`).
2. **Ortak alanlar** (`BaseRecord`): `createdAt`, `updatedAt` (epoch ms), `deletedAt` (yumuşak silme, `null` = canlı),
   `rev` (her güncellemede +1; ileride senkronizasyon için). Dexie kancalarıyla otomatik doldurulur.
3. **Zamanlı kayıtlar** (`TimedEntry`): `at` (epoch ms), `tzOffset` (dakika), `dayKey` (`YYYY-MM-DD`, gün başlangıcına göre),
   `source` (`manual | quickAdd | nlp | checkin | routine | widget | dial`).
4. **Gün anahtarı** yalnızca `core/time/toDayKey()` ile üretilir. Metin olarak sözlük sırasıyla sıralanabilir.
5. **Boolean alanlar indekslenmez** (IndexedDB anahtarı olamaz). Küçük tablolarda bellekte süzülür.
   `null`/`undefined` değerli alanlar indekse girmez; bu bilinçli kullanılır (ör. tarihsiz görevler).
6. **Birimler** alan adında veya tabloda sabittir: `amountMl`, `mg`, `durationMin`, `heightCm`, kilo `kg`.
7. **Sabit değer kümeleri** İngilizce string birleşimleridir (`'night' | 'nap'`); arayüz metni çeviriden gelir.
8. Modüller yalnızca kendi tablolarına yazar ([ARCHITECTURE.md](ARCHITECTURE.md) §3).

## 2. Şema v1 (Dexie tanımı)

```ts
db.version(1).stores({
  // Sistem
  appMeta: 'id',
  settings: 'id',
  profile: 'id',
  modules: 'id',
  dashboardLayouts: 'id',
  errorLog: '++seq, at',

  // Bugün ve ortak
  dayFlags: 'id, &dayKey',
  checkins: 'id, dayKey, [kind+dayKey]',
  reminderStates: 'id, status, scheduledAt',

  // Su (M07)
  waterLogs: 'id, dayKey, at',
  waterContainers: 'id',
  waterGoals: 'id, effectiveFrom',

  // Uyku (M08)
  sleepSessions: 'id, dayKey, start, type',

  // Ruh hali ve enerji (M10)
  moodEntries: 'id, dayKey, at, *emotions, *contexts',

  // Kafein (M13)
  caffeineLogs: 'id, dayKey, at',
  caffeineDrinks: 'id',

  // Döngü (M09)
  periods: 'id, startDayKey',
  cycleDays: 'id, &dayKey, *symptoms',

  // Görevler, rutinler, alışkanlıklar (M04, M05, M06) — planlayıcı (M03) bunları kullanır
  taskLists: 'id',
  tasks: 'id, status, dueDayKey, listId, parentId, scheduledStart, *tags, [status+dueDayKey]',
  taskCompletions: 'id, taskId, dayKey',
  routines: 'id',
  routineRuns: 'id, dayKey, [routineId+dayKey]',
  habits: 'id',
  habitLogs: 'id, dayKey, [habitId+dayKey]',

  // Beden ve bakım (M11, M12, M14, M15)
  bodyMeasurements: 'id, dayKey, [kind+dayKey]',
  meds: 'id',
  medLogs: 'id, dayKey, scheduledAt, [medId+dayKey]',
  exerciseLogs: 'id, dayKey, at',
  dailySteps: 'id, &dayKey',
  meals: 'id, dayKey, at, *tags',

  // Yansıma ve odak (M16, M17, M18, X11)
  journalEntries: 'id, dayKey, kind, *tags, *searchTokens',
  attachments: 'id, ownerId',
  goals: 'id, status',
  focusSessions: 'id, dayKey, startedAt, taskId',
  weeklyReviews: 'id, &weekKey',

  // Analiz ve öneri (M20, M21)
  insightsCache: 'id, computedAt',
  recommendationStates: 'id',
});
```

Tüm tablolar v1'de tanımlanır (modül sonradan açılsa da şema değişmez); tablolar fazlar ilerledikçe doldurulur.

## 3. Tablolar

### 3.1 Sistem

| Tablo | Alanlar | Not |
|---|---|---|
| `appMeta` | `id` (anahtar adı), `value` | `schemaVersion`, `installId` (cihazdan çıkmaz), `firstRunAt`, `onboardingCompletedAt`, `lastBackupAt`, `lastPurgeAt`, `lastInsightsRunAt`, `persistGranted` |
| `settings` | `id: 'settings'`, `dayStartMinutes` (240), `weekStartsOn` (1), `locale` (`tr`), `hideNotificationContent` (true), `quietHours` `{start,end}`, `reminderCategories` `{meds,water,routines,habits,tasks,checkins,backup,recommendations}`, `backupReminderDays` (7), `checkin` `{morningEnd:'12:00', eveningStart:'18:00'}`, `weeklyReview` `{weekday:0, time:'18:00'}`, `caffeine` `{halfLifeHours:5, dailyLimitMg:400, cutoffHoursBeforeBed:8.8}`, `water` `{reminderIntervalMin, defaultContainerId, autoExerciseBonus:true}`, `body` `{hideNumbers:false}` | Tekil kayıt. `theme` alanı tasarım 2.1'de kaldırıldı (tek tema); eski kayıtlarda kalırsa yok sayılır (indekssiz alan, şema sürümü değişmez) |
| `profile` | `id: 'profile'`, `displayName?`, `birthDate?`, `gender?` (`female\|male\|other\|unspecified`), `heightCm?`, `activityLevel?` (`sedentary\|light\|moderate\|high`), `usualSleep?` `{bedtime, wake}`, `work?` `{days[], start, end} \| 'irregular'`, `personalGoals[]`, `specialStatus` (`none\|pregnant\|breastfeeding`) | Tekil kayıt; tüm alanlar isteğe bağlı |
| `modules` | `id` (ModuleId), `enabled`, `enabledAt?`, `config` (modüle özel JSON) | Döngü onboarding bilgisi `cycle.config` içinde: `{lastPeriodStart, avgPeriodLength, avgCycleLength, regularity, hormonalContraception, gentleDismissedFor?}` (`gentleDismissedFor`: nazik notun kapatıldığı döngünün başlangıcı; yeni döngüde not yeniden görünebilir) |
| `dashboardLayouts` | `id` (`default`; ileride `morning\|day\|evening`), `widgets[]` `{instanceId, widgetType, moduleId, size: 'S'\|'M'\|'L'}`, `placedModules?[]` | Dizi sırası = görünüm sırası. Kapalı modülün widget'ı kayıtta kalır ama gösterilmez (modül yeniden açılınca geri gelir). `placedModules`: varsayılan widget'ı bir kez yerleştirilmiş modüller; yeni açılan modülün widget'ı bir kez sona eklenir, kullanıcı kaldırırsa geri gelmez |
| `errorLog` | `seq`, `at`, `message`, `stack?`, `context?` | En fazla 200 kayıt; yedeğe girmez |

### 3.2 Bugün ve ortak

| Tablo | Alanlar | Not |
|---|---|---|
| `dayFlags` | `dayKey` (tekil), `hardDay`, `sick`, `restDay`, `note?` | Zor gün modu (X10) |
| `checkins` | `kind` (`morning\|evening`), `dayKey`, `startedAt`, `completedAt?`, `steps` `{sleepSessionId?, moodEntryId?, intention?, priorityTaskIds?, gratitude?, summaryJournalId?, tomorrowTaskId?}`, `passedSteps?[]` (geçilen veya atlanan adım kimlikleri) | Yarıda kalan check-in, `passedSteps` dışındaki ilk adımdan devam eder |
| `reminderStates` | `id` = `moduleId:refId:scheduledAt`, `moduleId`, `refId`, `scheduledAt`, `status` (`shown\|done\|dismissed\|snoozed`), `snoozeUntil?` | Oluşumlar saklanmaz, hesaplanır; yalnızca durumları saklanır |

### 3.3 Sağlık modülleri

| Tablo | Alanlar | Not |
|---|---|---|
| `waterLogs` | TimedEntry + `amountMl`, `containerId?`, `note?` | |
| `waterContainers` | `name`, `amountMl`, `icon`, `order`, `isDefault` | Varsayılanlar: Bardak 200, Büyük bardak 300, Şişe 500 |
| `waterGoals` | `effectiveFrom` (dayKey), `goalMl`, `recommendedMl`, `breakdown[]` `{kind: 'base'\|'exercise'\|'pregnancy'\|'breastfeeding', ml, sourceId}`, `isCustom` | **Hedef geçmişi:** bir günün hedefi = `effectiveFrom ≤ dayKey` olan en son kayıt |
| `sleepSessions` | `type` (`night\|nap`), `start`, `end` (`null` = devam ediyor), `tzOffset`, `dayKey` (atama günü), `awakenings[]` `{start,end}`, `quality?` (1–5), `tags[]`, `note?`, `source` | Gece uykusu uyanış gününe atanır |
| `moodEntries` | TimedEntry + `mood?` (1–5), `energy?` (1–5), `emotions[]`, `contexts[]`, `note?` | En az biri dolu; yalnızca enerji kaydı geçerlidir (sabah check-in). Söylenmeyen değer uydurulmaz |
| `caffeineLogs` | TimedEntry + `drinkId?`, `name` (o anki ad), `volumeMl?`, `mg` | İçecek sonradan değişse de kayıt değişmez |
| `caffeineDrinks` | `name`, `defaultVolumeMl`, `mgPerServing`, `icon`, `order`, `isBuiltIn`, `sourceId?` | PRD M13 tablosundan tohumlanır |
| `periods` | `startDayKey`, `endDayKey` (`null` = devam ediyor), `note?` | Döngü = ardışık iki `startDayKey` arası |
| `cycleDays` | `dayKey` (tekil), `flow?` (`spotting\|light\|medium\|heavy`), `symptoms[]`, `discharge?`, `note?` | Semptom kimlikleri sabit listeden + `custom:<ad>`. `dayKey` tekil olduğu için silinmiş satır yeni kayıtta geri getirilir (yeniden eklenmez) |
| `bodyMeasurements` | TimedEntry + `kind` (`weight\|waist\|hip\|chest\|arm\|thigh\|bodyFat`), `value`, `unit` (`kg\|cm\|%`) | Eğilim kilo hesaplanır, saklanmaz |
| `meds` | `name`, `form`, `doseAmount`, `doseUnit`, `schedule` `{type: 'times'\|'weekdays'\|'everyNDays'\|'cyclic'\|'asNeeded', times[], days?, everyN?, cycleOn?, cycleOff?, cycleStart?, maxPerDay?}`, `startDayKey`, `endDayKey?`, `instructions?`, `stock?` `{count, perDose, refillThreshold}`, `family`, `archived` | |
| `medLogs` | `medId`, `scheduledAt?` (gerektiğinde ilaçta yok), `at?` (alındığı an), `tzOffset`, `dayKey`, `status` (`taken\|skipped`), `doseAmount`, `reason?` | "Kaçırıldı" kaydı otomatik yazılmaz |
| `exerciseLogs` | TimedEntry + `type`, `durationMin`, `intensity` (`light\|moderate\|vigorous`), `rpe?`, `distanceKm?`, `isStrength`, `note?` | |
| `dailySteps` | `dayKey` (tekil), `steps` | Elle giriş |
| `meals` | TimedEntry + `mealType` (`breakfast\|lunch\|dinner\|snack`), `description`, `tags[]`, `hungerBefore?`, `fullnessAfter?`, `attachmentIds[]`, `note?` | Kalori alanı yok |

### 3.4 Planlama modülleri

| Tablo | Alanlar | Not |
|---|---|---|
| `taskLists` | `name`, `family`, `order`, `archived` | Varsayılan liste: "Gelen kutusu" |
| `tasks` | `title`, `notes?`, `status` (`open\|done\|cancelled`), `priority` (0–3), `listId?`, `tags[]`, `dueDayKey?`, `dueTime?` (`HH:mm`), `durationMin?`, `scheduledStart?`, `scheduledEnd?` (planlayıcı bloğu), `recurrence?`, `parentId?` (alt görev), `order`, `completedAt?`, `reminderOffsetMin?` | Tekrarlayan görev tek kayıttır; tamamlanınca `taskCompletions`'a yazılır ve `dueDayKey` ilerler |
| `taskCompletions` | `taskId`, `dayKey` (tamamlandığı gün), `at`, `occurrenceDayKey` (tamamlanan oluşumun tarihi) | İstatistik ve geçmiş |
| `routines` | `name`, `timeOfDay` (`morning\|midday\|evening\|custom`), `time?`, `days[]` (0–6), `steps[]` `{id, text, durationMin?, action?: {moduleId, action, payload}}`, `reminder`, `archived`, `order` | Adım eylemi örn. `{moduleId:'water', action:'addLog', payload:{amountMl:250}}` |
| `routineRuns` | `routineId`, `dayKey`, `startedAt`, `completedAt?`, `doneStepIds[]`, `skipped`, `actionRefs?` `{stepId: kayıtId}` | `actionRefs` (Faz 2, indekssiz alan, göç gerekmez): modül eylemine bağlı adımın yazdığı kayıt; işaret kaldırılınca tam o kayıt geri alınır (PRD M05) |
| `habits` | `name`, `icon`, `family`, `kind` (`boolean\|count\|duration`), `target`, `unit?`, `frequency` `{type: 'daily'\|'weekdays'\|'timesPerWeek'\|'timesPerMonth'\|'everyNDays', days?, times?, n?}`, `startDayKey`, `reminderTime?`, `linkedMetric?` `{moduleId, metricId, threshold}`, `archived`, `order` | Bağlı metrikli alışkanlık otomatik işaretlenir |
| `habitLogs` | `habitId`, `dayKey`, `value`, `status` (`done\|partial\|skipped`), `at` | `skipped` = izin günü; seriyi bozmaz |

`RecurrenceRule`: `{ type: 'daily' | 'weekdays' | 'monthDay' | 'yearly' | 'everyNDays' | 'afterCompletion' | 'cyclic', days?, monthDay?, n?, on?, off?, anchorDayKey, until? }`

### 3.5 Yansıma ve odak

| Tablo | Alanlar | Not |
|---|---|---|
| `journalEntries` | `kind` (`journal\|note`), `dayKey?` (günlükte), `title?`, `body`, `tags[]`, `moodEntryId?`, `promptId?`, `attachmentIds[]`, `pinned`, `checklist?[]` `{id,text,done}`, `searchTokens[]` (türetilmiş) | Arama için bkz. §8 |
| `attachments` | `ownerTable`, `ownerId`, `blob` (Blob), `mime`, `width`, `height`, `sizeBytes` | Fotoğraflar; uzun kenar ≤1280 px JPEG |
| `goals` | `title`, `why?`, `kind` (`metric\|habit\|milestone`), `metric?` `{moduleId, metricId, aggregation, target, direction: 'increase'\|'decrease'\|'reach', unit, baseline}`, `habitIds[]`, `milestones[]` `{id,text,doneAt?}`, `startDayKey`, `dueDayKey?`, `status` (`active\|done\|paused\|archived`), `order` | İlerleme hesaplanır, saklanmaz |
| `focusSessions` | `kind` (`focus\|shortBreak\|longBreak`), `plannedMin`, `startedAt`, `endedAt?`, `pausedAt?`, `pausedTotalMs`, `taskId?`, `completed`, `dayKey` | Zaman damgası tabanlı sayaç |
| `weeklyReviews` | `weekKey` (tekil, `2026-W51`), `summary` (o anki özet görüntüsü), `reflection?`, `nextWeekFocus?` | |

### 3.6 Analiz ve öneri

| Tablo | Alanlar | Not |
|---|---|---|
| `insightsCache` | `id` = `hypothesisId:variant:asOfDayKey`, `computedAt`, `dataHash`, `result` `{status: 'insufficient'\|'none'\|'possible'\|'clear', n, rho?, q?, effect?, periodStart, periodEnd}` | Yedeğe girmez; yeniden hesaplanabilir |
| `recommendationStates` | `id` = ruleId, `lastShownAt?`, `timesShown`, `dismissedUntil?`, `neverShow` | Yedeğe girer |

## 4. İlişkiler

```
profile ─┐
settings ┤ (tekil)
modules ─┘
tasks ──< taskCompletions          habits ──< habitLogs          meds ──< medLogs
tasks ──< tasks (parentId)         routines ──< routineRuns       periods ··· cycleDays (dayKey aralığıyla)
taskLists ──< tasks                goals ··> habits / metrikler   journalEntries ──< attachments (ownerId)
moodEntries <·· journalEntries (moodEntryId)                      meals ──< attachments (ownerId)
caffeineDrinks <·· caffeineLogs (drinkId, anlık ad saklanır)      waterContainers <·· waterLogs
checkins ··> sleepSessions / moodEntries / journalEntries / tasks
```

`──<` bire çok, `··>` gevşek başvuru (hedef silinirse kayıt korunur, başvuru boşa düşer).

## 5. Sorgu desenleri

| İhtiyaç | Sorgu |
|---|---|
| Bugünün su toplamı | `waterLogs.where('dayKey').equals(today)` → canlı kayıtları topla |
| Bir günün su hedefi | `waterGoals.where('effectiveFrom').belowOrEqual(dayKey).last()` |
| Açık ve vadesi bugün/geçmiş görevler | `tasks.where('[status+dueDayKey]').between(['open', Dexie.minKey], ['open', today], true, true)` |
| Bir alışkanlığın haftası | `habitLogs.where('[habitId+dayKey]').between([id, mon], [id, sun], true, true)` |
| Bir ilacın bugünkü kayıtları | `medLogs.where('[medId+dayKey]').equals([medId, today])` |
| Döngü geçmişi | `periods.orderBy('startDayKey')` (canlı kayıtlar) |
| Belirli bir semptomu olan günler | `cycleDays.where('symptoms').equals('cramps')` |
| Kilo serisi | `bodyMeasurements.where('[kind+dayKey]').between(['weight', start], ['weight', end], true, true)` |
| Zaman çizelgesi | Etkin modüllerin `timeline` sağlayıcıları aynı `dayKey` ile paralel sorgulanır → `at`'e göre birleştirilir |
| Günlük arama | `journalEntries.where('searchTokens').startsWith(token)`; çok kelimede kesişim |

Yumuşak silinmiş kayıtlar (`deletedAt != null`) tüm okuma yardımcılarında süzülür.

## 6. Göç politikası

- Her şema değişikliği yeni `db.version(n)`; gerekiyorsa `.upgrade(tx => …)`.
- Her sürüm için **fikstür veritabanı** (önceki sürümle doldurulmuş) + göç testi (`fake-indexeddb`).
- Kullanıcı verisini silen veya geri dönüşsüz dönüştüren göç yazılmaz; gerekiyorsa önce yedek alınması istenir.
- `appMeta.schemaVersion` güncellenir.
- **Yedek dosyası göçleri** ayrı saf fonksiyonlardır (`migrateBackup(vN → vN+1)`): eski yedekler yeni sürümde açılabilir.

## 7. Yedekleme, silme ve saklama

| Konu | Kural |
|---|---|
| Yedeğe girer | Sistem tablolarından `settings`, `profile`, `modules`, `dashboardLayouts`, `appMeta` (yalnızca `onboardingCompletedAt`); tüm modül tabloları; `recommendationStates`; isteğe bağlı `attachments` |
| Yedeğe girmez | `insightsCache`, `errorLog`, `reminderStates` (geçici), `appMeta` geri kalanı |
| Yumuşak silme | Silinen kayıt 30 gün `deletedAt` ile kalır (geri alma), sonra temizlik görevi kalıcı siler |
| Modül verisini sil | Modülün `tables` listesindeki tabloları temizler (onaylı) |
| Tümünü sil | `Dexie.delete('beyz-routine-care')` + yerel ayar aynaları |

Yedek dosya biçimi: [ARCHITECTURE.md](ARCHITECTURE.md) §16.

## 8. Arama (Türkçe)

- `normalizeForSearch(text)`: `tr-TR` küçük harf → `ç→c, ğ→g, ı→i, i̇→i, ö→o, ş→s, ü→u` → harf/rakam dışını ayır →
  tekilleştir → ≥2 karakter → en fazla 500 belirteç.
- `searchTokens` kayıt yazılırken üretilir (başlık + metin + etiketler). Sorgu aynı fonksiyondan geçer.
- Böylece "gunluk" → "Günlük", "İstanbul" ↔ "istanbul" eşleşir.

## 9. Boyut tahmini

| Kaynak | Tahmin |
|---|---|
| Günlük kayıtlar (≈30 kayıt × ≈300 bayt) | ≈9 KB/gün → ≈3,3 MB/yıl |
| Fotoğraf (≈150–300 KB) | Günde 1 fotoğrafta ≈55–110 MB/yıl |

- Profil → Veri'de `navigator.storage.estimate()` ile kullanım gösterilir; fotoğraf toplamı ayrıca listelenir.
- Safari 17+ ana ekran uygulamasına tarayıcıyla aynı kaynak kotasını verir; kota hatası kullanıcıya açıklanır
  ([ARCHITECTURE.md](ARCHITECTURE.md) §8).

## 10. Örnek kayıtlar

```json
// waterLogs
{ "id": "6f1c…", "at": 1797512400000, "tzOffset": 180, "dayKey": "2026-12-17", "source": "dial",
  "amountMl": 250, "containerId": "c-glass", "createdAt": 1797512400000, "updatedAt": 1797512400000,
  "deletedAt": null, "rev": 1 }

// sleepSessions — 16→17 Aralık gecesi, uyanış gününe atanmış
{ "id": "a93e…", "type": "night", "start": 1797450000000, "end": 1797477000000, "tzOffset": 180,
  "dayKey": "2026-12-17", "awakenings": [{ "start": 1797460200000, "end": 1797461400000 }],
  "quality": 4, "tags": ["late-screen"], "source": "checkin", "createdAt": 1797477100000,
  "updatedAt": 1797477100000, "deletedAt": null, "rev": 1 }

// periods + cycleDays
{ "id": "p-2026-12-05", "startDayKey": "2026-12-05", "endDayKey": "2026-12-09", "createdAt": 1796461200000,
  "updatedAt": 1796806800000, "deletedAt": null, "rev": 2 }
{ "id": "cd-2026-12-06", "dayKey": "2026-12-06", "flow": "heavy", "symptoms": ["cramps", "fatigue"],
  "createdAt": 1796547600000, "updatedAt": 1796547600000, "deletedAt": null, "rev": 1 }

// meds — günde bir kez, stok takipli
{ "id": "m-vitd", "name": "D vitamini", "form": "tablet", "doseAmount": 1, "doseUnit": "tablet",
  "schedule": { "type": "times", "times": ["09:00"] }, "startDayKey": "2026-12-01",
  "stock": { "count": 28, "perDose": 1, "refillThreshold": 7 }, "family": "sage", "archived": false,
  "createdAt": 1795993200000, "updatedAt": 1797498000000, "deletedAt": null, "rev": 5 }
```
