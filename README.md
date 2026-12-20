# 120 Days at Anchor (Demirde)

Azaleasan mobil oyunu. Haciz konmuş 3.000 tonluk bir koster gemisi, Port Azaleasan demir yerinde bekletiliyor. Kaptan olarak altı kişilik mürettebatı 120 gün ayakta tutmaya çalışıyorsun.

## Platform

- Yalnızca mobil, yalnızca dikey ekran. Web sürümü yayınlanmayacak; tarayıcı yalnızca geliştirme sırasında hızlı deneme için.
- İlk etap yalnızca iOS (iPhone). Android şimdilik yok.

## Durum: Faz 1 prototipi

Bu sürüm 3D içermeyen bir kart motoru prototipi. Amacı oyunun kart döngüsünün eğlenceli olup olmadığını test etmek.

- Giriş ekranı: kaptan adı, cinsiyet, gemi adı, TR/EN seçimi (telefon Türkçe ise Türkçe açılır)
- Ambardaki yük her oyunda rastgele seçilir
- Gün döngüsü: sabah raporu → 2 gündüz kartı → akşam payı (eşit / yarım / çalışana öncelik) → 1 gece kartı
- 36 kart (22 gündüz, 6 zincir, 8 gece); kartı sağa/sola kaydırarak ya da butonlarla karar verilir
- Kaynaklar: yiyecek, su, yakıt, nakit, gövde. Karakterler: Rıza, Hamdi, Yaşar, Levan, Deniz (güven, moral, sağlık)
- Kart sürüklenince etkilenecek kaynak ve kişilerin üstünde nokta çıkar (miktar gösterilmez)
- Sonlar: prototip sonu (10. gün), isyan, tahliye, yalnız kaptan, karaçarşı
- Oyun her adımda cihaza otomatik kaydedilir
- Dikey mobil arayüz: ikonlu kaynak göstergeleri, güven halkalı mürettebat, başparmak bölgesinde karar butonları
- Alt sekme çubuğu: Güverte, Mürettebat (güven/moral/sağlık), Ambar (yük ve stoklar), Jurnal (kararlar), Ayarlar (dil, titreşim, yeni oyun)
- Titreşim: iOS'ta `@capacitor/haptics` ile

## Dosyalar

| Yol | İçerik |
| --- | --- |
| `www/js/cards.js` | Tüm kartlar (TR + EN). Yeni kart eklemek için yalnızca bu dosya |
| `www/js/engine.js` | Oyun kuralları, tüketim, sonlar, kayıt (arayüzden bağımsız) |
| `www/js/ui.js` | Ekranlar ve kaydırma |
| `www/js/i18n.js` | Arayüz metinleri |
| `www/js/icons.js` | Arayüz ikonları (SVG) |
| `tools/simulate.mjs` | Motoru binlerce kez rastgele oynatıp sonların dağılımını gösterir |

## Çalıştırma

```
npm run serve        # tarayıcıda http://localhost:8080
npm run simulate     # denge testi (Node gerekir)
```

## Sıradaki adımlar

1. iOS derlemesi: ShipMaze'deki GitHub Actions iş akışını ve secret'ları bu depoya kopyalayıp TestFlight'a göndermek
2. Faz 1 testinden sonra: 3D koster sahnesi (Faz 2), karakter modelleri (Faz 3)
3. Uygulama kimliği şimdilik `com.azaleasan.demirde`; App Store kaydı açılmadan değiştirilebilir
