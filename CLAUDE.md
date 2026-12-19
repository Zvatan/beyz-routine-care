# Beyz Routine&Care — CLAUDE.md

Kişisel yaşam yönetimi + sağlık takibi + alışkanlık + günlük planlama PWA'sı. Tek kullanıcı, iPhone (iOS 26) öncelikli,
çevrimdışı, veri yalnızca cihazda (IndexedDB). GitHub Pages'te yayınlanır; Safari → Paylaş → Ana Ekrana Ekle ile
standalone kullanılır. Ana ekran adı **Beyz Care**.

Kullanıcıyla **Türkçe** konuş. Kod, tanımlayıcılar ve commit mesajları **İngilizce**; arayüz metinleri Türkçe ve
yalnızca çeviri dosyalarında.

## Dokümanlar (önce bunları oku)

| Dosya | Ne söyler | Ne zaman bakılır |
|---|---|---|
| [PRD.md](PRD.md) | Ne yapılacak: modüller (M01–M23, X01–X14), kurallar, kabul maddeleri, sağlık kaynakları | Her özellik öncesi |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Nasıl görünür: token'lar, Gün Çiçeği (Ritim Kadranı), bileşenler, hareket, metin dili | Her arayüz işi öncesi |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Nasıl kurulur: klasörler, modül sözleşmesi, veri akışı, PWA, yedek, test | Her kod işi öncesi |
| [DATABASE.md](DATABASE.md) | Veri: Dexie şeması, tablolar, sorgular, göçler | Veriye dokunan her iş |
| [ROADMAP.md](ROADMAP.md) | Ne zaman: fazlar, bitiş kriterleri, faz kapısı | Faz başı ve sonu |
| [TASKS.md](TASKS.md) | Şu an ne: aktif faz, görevler, cihaz doğrulamaları, ilerleme günlüğü | Her oturumun başında |

Çelişkide öncelik: kullanıcının son açık kararı → PRD → DESIGN_SYSTEM / ARCHITECTURE / DATABASE → ROADMAP → TASKS.
Karar değişirse **önce ilgili dokümanı güncelle, sonra kodu yaz.**

## Çalışma kuralları

1. **Tek seferde tek faz.** TASKS.md'deki aktif fazın sıradaki görevinden devam et. Faz dışı iş yapma; gerekiyorsa
   TASKS.md'ye ekle ve kullanıcıya sor. Bütün uygulamayı tek seferde geliştirme.
2. Görev bitince TASKS.md'de işaretle. Faz sonunda **faz kapısını** (ROADMAP §5) eksiksiz uygula: lint, typecheck,
   test, build, Playwright MCP duman testi, regresyon, iPhone kontrol listesi, TASKS/ROADMAP güncellemesi.
   Kullanıcı onayı olmadan sonraki faza geçme.
3. Kütüphane API'si veya kurulum için önce **Context7**; eğitim verisine güvenme.
4. Sağlık hesabı veya eşik ekleyeceksen birincil kaynağı doğrula ve PRD §17'ye yaz. Kaynaksız sayı kullanma.
5. Dışa dönük veya geri alınması zor işlemlerden önce (repo oluşturma, push, harici servis) kullanıcıya sor.

## Kod kuralları

- TypeScript strict; `any` yok. Klasör yapısı ve bağımlılık kuralları ARCHITECTURE §4'te:
  `modules/*` birbirini doğrudan içe aktarmaz; `core/*` modül/özellik içe aktarmaz.
- **Veri:** yalnızca repository fonksiyonlarıyla yaz; Dexie tek doğruluk kaynağı (Zustand yalnızca geçici arayüz durumu).
  `dayKey` yalnızca `core/time/toDayKey()` ile (asla `toISOString().slice(0, 10)`). Silme yumuşak. Her şema değişikliği
  yeni Dexie sürümü + fikstürlü göç testi.
- **Alan mantığı** saf fonksiyon + Vitest; alan klasörlerinde kapsam ≥ %90.
- **Tasarım:** yalnızca token'lar (ham hex, px font, keyfi süre yok). Pastel `fill` = yüzey/iz, aile `ink` tonu = metin/ikon/
  ilerleme yayı, `mid` = grafik serisi, `pop` = yalnızca büyük dekoratif şekil (üstünde `on-pop`). Marka `accent`
  (ahududu) ekran başına az kullanılır; renk modül ailelerinden gelir. Başlık yazısı Fraunces (`font-display`, ≥20 pt),
  gövde sistem yazısı. Emoji ikon yok; Lucide. Azaltılmış hareket ve iOS metin boyutu her bileşende.
- **Sağlık dili:** teşhis/tedavi/doz önerisi yok; ilişkiler neden-sonuç diliyle yazılmaz; tahminler "tahmini" ve aralıkla;
  döngü tahminleri doğum kontrolü için değildir (sabit uyarı metni PRD M09).
- **Gizlilik:** çalışma anında ağ isteği yok; üçüncü taraf betik/analitik yok; yazı tipleri pakete gömülü (dış sunucudan
  yükleme yok); kullanıcı verisini `console`'a yazma; bildirim metinleri varsayılan olarak genel.
- **Performans:** modül ekranları, Recharts ve `@dnd-kit/react` tembel parçalarda; ilk sayfa JS ≤ 250 KB gzip.
- **Dürüst arayüz:** uygulama kapalıyken bildirim yok; bunu ima eden metin veya arayüz yazma.

## Stack

Vite 8 · React 19 · TypeScript 7 · Tailwind CSS 4 · Dexie 4 (+ dexie-react-hooks) · Zustand 5 · React Router 8
(`createHashRouter`) · Recharts 3 · Motion 15 · Lucide React · date-fns 4 · `@dnd-kit/react` (sabit sürüm) ·
vite-plugin-pwa 2 · i18next · Vitest + fake-indexeddb. Ayrıntı ve gerekçeler: ARCHITECTURE §2 ve §25.
Statik SPA — **Next.js değil, sunucu yok.** Faz 0'dan önce yalnızca Vite + React + vite-plugin-pwa kurulu.

## Komutlar

| Amaç | Komut |
|---|---|
| Geliştirme | `npm run dev` |
| Build (lokal) | `npm run build` |
| Build (GitHub Pages) | `BASE_PATH=/beyz-routine-care/ npm run build` |
| Önizleme | `npm run preview` |
| Lint | `npm run lint` |
| Typecheck / test / kontrast / paket bütçesi | `npm run typecheck` · `npm test` · `npm run check:contrast` · `npm run check:bundle` (build sonrası) |

## Kritik ortam notları

- **Klasör adındaki `&`** Windows'ta cmd.exe'yi bozar. Gitignore'lu `.npmrc` npm betik kabuğunu Git Bash yapar.
  Klasör yeniden adlandırılırsa `.npmrc` silinebilir. CI (Linux) etkilenmez.
- Git Bash ile lokalde `BASE_PATH` verirken `MSYS_NO_PATHCONV=1` ekle (yoksa `/x/` → `C:/Program Files/Git/x/` olur).
- GitHub Pages proje sitesi `/<repo-adı>/` altında yayınlanır. Uygulamada mutlak `/` yolu yazma;
  `import.meta.env.BASE_URL` kullan. Yönlendirme hash tabanlı.
- iOS: Safari ve ana ekran uygulamasının depolaması ayrıdır (kurulum kapısı); standalone'da yalnızca
  `apple-touch-icon` kullanılır; güvenli alan için `viewport-fit=cover` + `env(safe-area-inset-*)`; `100dvh`;
  standalone'da tarayıcı geri düğmesi yoktur.
- Playwright MCP ve Context7 MCP proje kapsamında (`.mcp.json`); yeni oturumda onay gerekir.

## Skill / MCP yönlendirme

| Durum | Kullan | Not |
|---|---|---|
| Yeni ekran/bileşenin görsel kararları, tipografi, kadran | `frontend-design` | DESIGN_SYSTEM'e bağlı kal; yeni karar alırsan dokümana yaz |
| UX kuralları, erişilebilirlik, stil araştırması | `ui-ux-pro-max` (eklenti) | Veri kaynağı; çıktısını DESIGN_SYSTEM ve `frontend-design` süzgecinden geçir |
| React bileşeni yazma/refactor, re-render, paket boyutu | `vercel-react-best-practices` | Yalnızca istemci tarafı kurallar |
| Arayüz incelemesi / erişilebilirlik denetimi | `web-design-guidelines` | Faz kapılarında ve Faz 7 denetiminde |
| Kütüphane/API/kurulum sorusu | Context7 MCP (+ `context7-mcp` skill, `.claude/rules/context7.md`) | Kod yazmadan önce |
| Mobil ekran testi, ekran görüntüsü, SW/manifest kontrolü | Playwright MCP | iPhone 15 + WebKit, headless, izole profil |
| Tasarım token mimarisi | `design-system` (eklenti) | Yalnızca token yapısı için; değerler DESIGN_SYSTEM'den |

### Bu projede kullanma

- `banner-design`, `brand`, `slides`, `design` (eklentiyle gelen): kapsam dışı. `design` harici yapay zekâ API'leri
  (Gemini vb.) çağırabilir — kullanıcı açıkça istemedikçe çalıştırma.
- `ui-styling`: shadcn/ui varsayar; shadcn kullanmıyoruz. Bileşenler kendi tasarım sistemimizden gelir.

## Çakışan talimatlar ve çözümleri

1. **`frontend-design` ↔ `ui-ux-pro-max`:** biri "özgün ve cesur" der, diğeri hazır stil/palet önerir →
   `ui-ux-pro-max` kısıt ve UX/a11y kuralları için, nihai görsel karar DESIGN_SYSTEM ve `frontend-design`'da.
2. **Skill önerisi ↔ DESIGN_SYSTEM:** onaylı tasarım sistemi (DESIGN_SYSTEM 2.1: Gün Çiçeği, tek açık tema, şeker pembesi zemin, bahar
   bahçesi paleti, Fraunces + sistem yazısı) kazanır. `ui-ux-pro-max`'in önerdiği Lora/Raleway ve hazır paletler kullanılmıyor.
3. **`vercel-react-best-practices` Next.js odaklıdır:** RSC, Server Actions, `next/dynamic`, `after()` ve sunucu önbelleği
   kuralları uygulanmaz; istemci kuralları geçerlidir.
4. **`ui-ux-pro-max` dokümanı `python3` kullanır:** bu makinede `python3` çalışmaz; `python` kullan:
   `python "$env:USERPROFILE\.claude\plugins\cache\ui-ux-pro-max-skill\ui-ux-pro-max\2.15.0\.claude\skills\ui-ux-pro-max\scripts\search.py" "<sorgu>" --design-system`
5. **`ui-ux-pro-max` landing page kalıpları önerir** (hero, testimonial, CTA): bu bir uygulama; tab bar, liste,
   alt panel, kontrol listesi kalıplarını kullan.
6. **Playwright WebKit ≠ gerçek iOS Safari:** standalone mod, ana ekrana ekleme, iOS depolama ve dokunmatik davranışı
   emüle edilemez (`maxTouchPoints = 0`). Playwright = düzen/viewport/regresyon; nihai doğrulama gerçek iPhone'da.
7. **Context7 "web aramasından önce Context7" der:** kütüphane dokümanında uy; Apple/WebKit platform davranışları
   için web araması serbest.

## Doğrulama alışkanlığı

Arayüz değişikliğinden sonra: `npm run build` → `npm run preview` → Playwright MCP ile 393×659 iPhone viewport'unda
ekran görüntüsü (tek tema) + konsol hatası kontrolü. Faz sonunda ROADMAP §5 faz kapısının tamamı.
