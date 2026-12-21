# Dış kaynaklı varlıklar

| Varlık | Kaynak | Lisans |
| --- | --- | --- |
| Mürettebat karakterleri (Rıza, Hamdi, Yaşar, Levan, Deniz): gövde, deri, saç, iş tulumu, sivil kıyafet | MakeHuman sistem varlıkları + MPFB2 — https://static.makehumancommunity.org (Catch & Capital için üretilen dosyalardan alındı) | CC0 1.0 |
| Karakter hareketleri (bekleme, yürüme, el sallama, sohbet, halat çekme, olta, gözetleme, sigara) | Adobe Mixamo — https://www.mixamo.com | Mixamo kullanım şartları: oyuna gömülü ticari kullanım serbest. Ham FBX dosyaları depoda yok; yalnız oyuna pişirilmiş kemik dönüşleri (`www/models/crew/anims.json`) |
| Three.js 3D kütüphanesi | https://threejs.org | MIT (`www/vendor/three-LICENSE.txt`) |

Gemi, deniz, liman, ikon ve müzik bu proje için kodla üretildi (Azaleasan'a ait). Müzik ve ortam sesleri Web Audio ile oyun içinde sentezlenir; ses dosyası kullanılmaz.

Karakter dosyaları `tools/extract_crew.mjs` ile Catch & Capital deposundan çıkarılır.
