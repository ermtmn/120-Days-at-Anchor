# Gözcüler (akıllı sanal oyuncu)

Düğmeye basan oyuncu (`tools/player`) çökme, taşma ve dengeyi bulur; bunlar "gördüğü şey mantıklı mı" diye bakar. Yerel sunucu gerekir: `cd www && python3 -m http.server 8765`.

| Betik | Ne arar |
|---|---|
| `node metin.mjs 300` | Kartın söylediği saat, hava, deniz, jeneratör, stok, kişi ile oyunun o anki durumu |
| `gece_kartlari.py CIKTI` | Her gece olayı: üstteki saat, açılan yer, adı geçenler sahnede mi |
| `esya.py` | Havada duran, iç içe geçen, çift olan eşya; eşyadan geçen oda yolları |
| `davranis.py 40` | Mürettebat: eşyanın içinde, salonda ayakta, yerinde yürüyen, iç içe |
| `isaretler.py` | İş ve olay işaretleri dar ekranda birbirini, isimleri ya da sayaçları örtüyor mu, hepsine dokunulabiliyor mu |
| `hepbirden.py` | Güvertedeki işler aynı anda verilince herkes işine varıyor mu, biri dar geçidi kapatıp ötekini bekletiyor mu |
| `dokunus.py` | Parmak yoldayken işaret kayarsa dokunuş yine hedeflenen işi açıyor mu |
| `temas.py` | El tuttuğu şeye değiyor mu (bardak, sigara, olta; santimetreyle), beden masaya giriyor mu, bardak dudağa geliyor mu, herkes konuşana bakıyor mu. Oynayan sanal oyuncu da 120 gün boyunca aynı denetimi yapar (`GÖZCÜ` satırları) |
| `gorev.py CIKTI` | Kartta yazan işle karakterin yaptığı aynı mı: her işi arayüzden başlatır; alet elde mi, el değiyor mu, hareket ediyor mu, bakış işte mi. **Kareleri gözle incele** |
| `govde.py 60` | Gövde gerçek yüzeylerin içine giriyor mu. Oyunun yürüme haritasına sormaz (harita yanlışsa `davranis.py` göremez, bu görür) |
| `kalabalik.py 60` | Beş kişi dar yerde yürürken HER KAREDE en yakın iki kişinin arası |
| `tur.py CIKTI --durum gece` | Her köşeden göz hizası kareler. **Kareler tek tek gözle incelenir**, yalnız çalıştırmak yetmez |
| `titreme.py`, `kapali_levha.py`, `erisim.py`, `guverte_yolu.py`, `canli_izleme.py` | Yanıp sönen yüzey, kapanan levha, ulaşılamayan yer, güverte yolları |

Göz turunda sor: Saat, hava, ışık birbirini tutuyor mu? Bu eşya neyin üstünde duruyor? Bundan gemide gerçekten kaç tane olur? 1978 yapımı koster için doğru mu? Kişi bunu neden ayakta yapıyor? Gece parlamaması gereken ne parlıyor?
Yeni kart eklenince: gece kartıysa `www/js/nights.js` tablosuna saatini, yerini ve kişilerini yaz; metin gözcüsünü çalıştır.
