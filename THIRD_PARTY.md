# Dış kaynaklı varlıklar

| Varlık | Kaynak | Lisans |
| --- | --- | --- |
| Mürettebat karakterleri (Rıza, Hamdi, Yaşar, Levan, Deniz): gövde, deri, saç, iş tulumu, sivil kıyafet | MakeHuman sistem varlıkları + MPFB2 — https://static.makehumancommunity.org (Catch & Capital için üretilen dosyalardan alındı) | CC0 1.0 |
| Karakter hareketleri (bekleme, yürüme, el sallama, sohbet, halat çekme, olta, gözetleme, sigara) | Adobe Mixamo — https://www.mixamo.com | Mixamo kullanım şartları: oyuna gömülü ticari kullanım serbest. Ham FBX dosyaları depoda yok; yalnız oyuna pişirilmiş kemik dönüşleri (`www/models/crew/anims.json`) |
| Dokular: metal sac (metal_plate), laminat (laminate_floor_02), lambri (white_planks_clean), açık meşe (white_oak_veneer), beton (concrete_floor_worn_001), ahşap (rough_wood), güverte (wood_floor_deck), sıva (plastered_wall_02) | Poly Haven — https://polyhaven.com (Catch & Capital'da 512 px'e küçültülmüş hali, `tools/extract_tex.mjs`) | CC0 1.0 |
| Dokular: eskimiş boya, oluklu sac, kepenk sacı, halat, kumaş, su normali | Catch & Capital'ın kendi üretimi (tools/texgen) | Azaleasan'a ait |
| Three.js 3D kütüphanesi | https://threejs.org | MIT (`www/vendor/three-LICENSE.txt`) |

Gemi, deniz, liman, ikon ve müzik bu proje için kodla üretildi (Azaleasan'a ait). Müzik ve ortam sesleri Web Audio ile oyun içinde sentezlenir; ses dosyası kullanılmaz.

Karakter dosyaları `tools/extract_crew.mjs` ile Catch & Capital deposundan çıkarılır.

## Mürettebat portreleri

`www/img/crew/*.jpg` — proje sahibinin yapay zekâ ile ürettiği ve sağladığı görsellerden kırpılmıştır (gerçek kişiler değildir).

## Gökyüzü ve okyanus

`www/js/cc_env.js` — bulut kubbesi, ay, yıldızlar, güneş halesi ve Gerstner okyanusu, proje sahibinin kendi oyunu Catch & Capital kaynak kodundan uyarlanmıştır.

## Olta takımı ve balık kovası

`www/models/props/tackle.glb`, `www/models/props/bucket_fish.glb` — "Fishing Supplies Set", FrodoUndead (https://sketchfab.com/FrodoUndead), https://sketchfab.com/3d-models/fishing-supplies-set-8742c7af23584443a42c24e52d25b60c — **CC BY 4.0** (ticari kullanım serbest, ad anılmalı). Catch & Capital'deki dosyalardan alındı. Ad, oyun içinde Ayarlar > Emeği geçenler bölümünde anılır.
Oltacı düzeni (kamış, misina, balık çekme döngüsü) Catch & Capital kaynak kodundan uyarlanmıştır.

## Bayraklar

`www/img/flags/*.svg` — flag-icons 7.9.0, Panayiotis Lipiridis, https://github.com/lipis/flag-icons — MIT (`www/img/flags/LICENSE`).

## Reklam ve satın alma

- `@capacitor-community/admob` — MIT. Google Mobile Ads SDK ve UMP (Google'ın kendi koşulları).
- `@capgo/native-purchases` — MPL-2.0 (değiştirilmeden kullanılıyor; kaynak kodu npm'de açık). StoreKit 2.
- `@capacitor/share`, `@capacitor/filesystem` — MIT.
