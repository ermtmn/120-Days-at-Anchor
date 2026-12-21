# 120 Days at Anchor (Demirde)

Azaleasan mobil oyunu. Haciz konmuş 3.000 tonluk bir koster gemisi, Port Azaleasan demir yerinde bekletiliyor. Kaptan olarak altı kişilik mürettebatı 120 gün ayakta tutmaya çalışıyorsun.

## Platform

- Yalnızca mobil, yalnızca dikey ekran. Web sürümü yayınlanmayacak; tarayıcı yalnızca geliştirme sırasında hızlı deneme için.
- İlk etap yalnızca iOS (iPhone). Android şimdilik yok.

## Durum: 3D prototip (0.4.0)

Ana ekran 3D koster gemisi (Three.js). Kararlar ve işler gemide görünür; işler gerçek zamanlı sürer.

- **Gün akışı:** sabah raporu → gün içinde olaylar ve işler → oyuncu "Günü bitir" der → akşam payı (eşit / yarım / çalışana öncelik) → gece olayı → yeni gün. Olaylar bitmeden gün bitmez.
- **Olaylar:** konuşan kişinin başında "!" balonu çıkar. Dokununca sahnenin üstünde küçük bir kart açılır. Bazı kararlar doğrudan bir iş başlatır (ör. "Rıza makineye insin").
- **Gerçek zamanlı işler** (`www/js/jobs.js`):

  | İş | Kim | Süre | Sonuç | Sahnede |
  | --- | --- | --- | --- | --- |
  | Jeneratörü çalıştır | Rıza | 5 dk | Işıklar yanar, her gün yakıt yer | Kapı önünde alet çantası, kıvılcım; sonra pencereler yanar, bacadan duman |
  | Balık tut (günde 1) | Levan | 20 dk | Yiyecek | İskele küpeştesinde olta; sonra kova |
  | Yağmur suyu topla (günde 1) | Deniz | 10 dk | Su | Ambar kapaklarında branda ve variller |

- **Acele ettir:** süre yarıya iner, %30 kaza riski. **Reklam izle:** süre yarıya iner (prototipte reklam yok, doğrudan çalışır).
- **Bildirim:** iş bitince iOS yerel bildirimi gelir (`@capacitor/local-notifications`). Uygulama kapalıyken de süre işler.
- 1. gün jeneratör durmuş, gemi karanlık başlar.
- **Mürettebat:** MakeHuman karakterleri, Mixamo hareketleri (yürüme, bekleme, el sallama, halat çekme, olta, sigara). Olayı olan kişi el sallar; işteki kişi işin hareketini yapar; iş tulumları rol renginde. Ambar kapaklarının üstünden değil, borda yürüyüş yolundan yürürler.
- **Koster (kodla):** paslı borda ve güverte, yükseltilmiş baş kasara, ırgat ve çapalar, küpeşte duvarı, babalar, köprüüstü kanatları, seyir fenerleri, filika, can salları, pruvada oyuncunun verdiği gemi adı.
- **Müzik:** melankolik, hafif gerilimli; oyun içinde üretilir (la minör akorlar, seyrek piyano, derinden nabız). Gece ve kıtlıkta gerilim artar. Arkada dalga sesi ve gemi gıcırtısı. Ayarlar'dan müzik ve ortam sesi ayrı ayrı kapatılabilir. iPhone sessiz moddaysa ses çıkmaz.
- Alt sekmeler: Güverte (3D), Mürettebat, Ambar, Jurnal, Ayarlar.
- Prototip 10 gün sürer; sonlar: prototip sonu, isyan, tahliye, yalnız kaptan, karaçarşı.

Tarayıcıda hızlı deneme: `http://localhost:8080/?ts=60` süreleri 60 kat hızlandırır (yalnızca tarayıcıda; iPhone'da çalışmaz).

## Dosyalar

| Yol | İçerik |
| --- | --- |
| `www/js/cards.js` | Tüm kartlar (TR + EN). Yeni kart eklemek için yalnızca bu dosya |
| `www/js/engine.js` | Oyun kuralları, tüketim, sonlar, kayıt (arayüzden bağımsız) |
| `www/js/ui.js` | Ekranlar, sahne üstü kartlar, iş sayaçları, bildirimler |
| `www/js/scene.js` | 3D sahne: gemi, deniz, liman, mürettebat, iş görselleri |
| `www/js/jobs.js` | Gerçek zamanlı işler (süre, kim, sonuç) |
| `www/js/crew3d.js` | Mürettebat karakterleri ve hareket oynatıcı |
| `www/js/audio.js` | Müzik ve ortam sesi (Web Audio) |
| `www/models/crew/` | Karakter modelleri (GLB) ve hareketler |
| `www/vendor/` | Three.js (MIT) ve GLTF yükleyici |
| `www/js/i18n.js` | Arayüz metinleri |
| `www/js/icons.js` | Arayüz ikonları (SVG) |
| `tools/simulate.mjs` | Motoru binlerce kez rastgele oynatıp sonların dağılımını gösterir |

## Çalıştırma

```
npm run serve        # tarayıcıda http://localhost:8080
npm run simulate     # denge testi (Node gerekir)
```

## Sıradaki adımlar

1. iOS derlemesi hazır: kurulum için `docs/ios-derleme.md` (Bundle ID, App Store Connect kaydı, GitHub secret'ları)
2. Faz 1 testinden sonra: 3D koster sahnesi (Faz 2), karakter modelleri (Faz 3)
3. Uygulama kimliği şimdilik `com.azaleasan.demirde`; App Store kaydı açılmadan değiştirilebilir
