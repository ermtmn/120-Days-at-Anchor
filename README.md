# Dead Anchor

Azaleasan mobil oyunu. Armatörü 3.000 tonluk koster MV Azaleasan'ı sigorta parası için terk etmiş ve fırtınada batsın diye açık suya demirletmiş. Kaptan olarak yedi kişilik mürettebatı 200 gün ayakta tutmaya çalışıyorsun.

## Platform

- Yalnızca mobil, yalnızca dikey ekran. Web sürümü yayınlanmayacak; tarayıcı yalnızca geliştirme sırasında hızlı deneme için.
- İlk etap yalnızca iOS (iPhone). Android şimdilik yok.

## 0.49.0 — Reklamsız sürüm

- Reklamla ilgili her şey kaldırıldı: AdMob eklentisi, izleme izni (ATT) ve SKAdNetwork listesi, geçiş ve ödüllü reklamlar, izin formu, ayar satırı ve metinler. Tek gelir Tam Sürüm.
- Reklama bağlı yardımlar herkese ücretsiz: erzak teknesi günde 1, işi hızlandır günde 1 iş (`engine.js canBoost`), kötü sondan bir gün geri dön oyun başına 1.
- Reklam ileride istenirse son reklamlı sürüm: 0.48.2 (commit 4e65990).

## 0.48.2 — Yağmur sesi

- Yağmur sesi %40 kısıldı ve yalnız güvertedeyken duyulur; odalarda ve menü sayfalarında susar (`audio.js rainLevel`, `mood.out`).

## 0.48.1 — Kahve içenler, Hamdi'nin sigarası

- Masada her öğün 2-3 kişi çay yerine kahve içer (`scene.js coffee`, fincan `interiors.js teaGlass`); sıra güne ve öğüne göre değişir.
- Hamdi de Yaşar gibi gündüz salonda otururken sigara içer (`SMOKES`), salona daha sık uğrar.
- Hediye "Aç" düğmesi büyüdü; İngilizce ihtiyaç satırı düzeltildi. Oyuncu: HIZ=1 hızlı akış, DOK kayıt dökümü, İngilizce oyunda Türkçe metin denetimi.

## 0.48.0 — İşler ve görevler dönüşümlü

- Her kişinin 3–5 işi var; panoya her gün yalnız bir kısmı çıkar (`jobs.js board`), dün yapılan bugün gelmez. Jeneratör, su, yemek, balık ve yağmur suyu her gün durur.
- 16 yeni günlük iş ve 4 acil iş (çatlağı takozla, kapakları bağla, palet kes, kayıp parçayı ara). Acil iş yalnız gerektiğinde, listenin en üstünde çıkar.
- 30 günlük, 10 haftalık görev; günlük görev en az bir hafta, haftalık iki hafta tekrar gelmez.
- Yeni iş eklenince: `jobs.js` (at, who), `work.js` BUILD, `i18n.js` ve `tools/gozcu/gorev.py` BEK satırı.

## 0.47.0 — "Ne yapalım?", bilekler

- "Zamanı ilerlet" yerine **Ne yapalım?**: mürettebatla otur, gemiyi dolaş, telsiz başında bekle (`engine.js passTime`, metinler `i18n.js pass`). Her seçim 2–3 saat; aynı gün tekrarı daha az işe yarar. Telsiz yarının havasını öğretir (`forecast`), öğrenilen hava değişmez. Adı geçen kişiler masada görünür (`scene.gather`).
- **Bilek:** `pose.js grip` sapın çevresinde bileği en az büken tutuşu ve dirsek yönünü arar; çay içerken dirsek yana kalkar. Yeni gözcü `tools/gozcu/bilek.py` (16 iş + masa).
- Olta tamirinde el kamışın üstünde çalışır, içinden geçmez. Tatlı su yapıcı levhası kaburganın önünde (titreme). Bildirim İşler düğmesini örtmez.

## 0.46.1 — küçük kusurlar

- Gece kavgası kuzinenin önündeki açık yerde geçer; iki kişi de karşıda, yüz yüze görünür (`NIGHT_STAND.n_feud`).
- Salonda yerine yürüyen, oturanlardan kaçıp duvara sürtünmez; güvertede duranlar ambarla küpeştenin ortasında, birbirinden en az 0,75 birim uzakta durur.
- Rehber balonu yürüme düğmesinin üstüne binmez; "günü bitir" metni gerçek kurala göre düzeltildi (işler de bitmiş olmalı).

## 0.46.0 — yeni hikâye, 200 gün, tek "İşler" düğmesi

- **Hikâye:** haciz, mahkeme ve açık artırma kalktı. Armatör gemiyi sigorta parası için terk etti; inen, maaşından vazgeçmiş sayılıyor. Ana hikâye `www/js/cards_story.js`: haftalık haberler (28 hafta), eksik çekvalf klapesi (105. gün), Levan'ın itirafı (136), acentenin teklifi (175), büyük fırtına (181–184), "Neden hâlâ yüzüyor?" (187), maaşlar (195). Bayraklar claim → case → evidence → wages; eski kayıttaki lawyer/auction/sold/hidCourt `migrate` içinde çevrilir.
- **200 gün:** 1. gün haziran ortası, 200. gün yıl sonu. Evreler 1–30, 31–80, 81–140, 141–200. Kış kartları `cards_s4.js`. Bölüm hediyeleri 30, 60, 90, 120, 150, 179, 199. Yıpranma 25 günde bir kademe.
- Kart alanları: `gone: 'levan'` (yalnız o kişi ayrıldıysa), `full: true` (yalnız kimse ayrılmadıysa).
- **Ekran:** süre kutuları ve iş ikonları yerine tek "İşler" düğmesi (kaç iş sürüyor, kaç kişi boşta); listeden kişi, sonra iş seçilir. Sahnede yalnız olayların sarı "!" işareti ve küçük kuşbakışı düğmesi kalır.
- `firestore.rules` 200 güne ve 7 mürettebata göre (eskiden 120 ve 5 idi, uzun oyunlar reddedilirdi); `tools/simulate.mjs` bu iki sınırı oyunla karşılaştırır.
- Sanal oyuncu `tools/player/oyun_200.py`; `isaretler.py` ve `dokunus.py` artık olay işaretlerini dener.

## Durum: 0.30.0 — giriş ekranı, üç katlı koridor, kişisel kamaralar

- Giriş: ad her dilde "120 Days at Anchor"; sol üstte uygulama logosu; gemi görseli artık dönüyor (oyundaki gemiden çizilmiş 36 karelik çevre görüntüsü `img/ship_turn.jpg`), parmakla döndürülür, bırakınca savrulur; inşa yılı 1978.
- Koridor üç kat: alt (makine, ambar, ana güverte çıkışı), orta (beş mürettebat kamarası, salon, filika güvertesi çıkışı), üst (köprüüstü, kaptan, köprü kanadı çıkışı). Pirinç kapı levhaları; merdiven düğmeleri ekranda sabit ve büyük (Yukarı çık / Aşağı in), kat değişince adı gösterilir.
- Eski ve terk edilmeye yüz tutmuş dokular (tuvalde üretilir): pas akıntılı, dökülmüş boyalı perdeler; lekeli, aşınmış muşamba; su lekeli, eksik panelli tavan; sarkan kablo, boru demetleri, titreyen floresan.
- Her mürettebatın ayrı kamarası (cabin_riza … cabin_deniz), sahibinin tarzında: Rıza derli toplu (kitaplar, alet çantası, radyo, fotoğraf), Hamdi dağınık (kül tablası, rakı, iskambil), Yaşar (baharatlar, önlük, aşçı şapkası, çamaşır), Levan (olta, boş votka şişeleri, ağ, posterler), Deniz (kitaplar, dizüstü, gitar, rulo haritalar). Geceleri herkes kendi kamarasında uyur.
- Güvertede yollar: orta kat (salon, kamaralar) 1. kat kapısından, üst kat (köprüüstü, kaptan) köprü kanadından.

## 0.29.3 — köprüüstü, logo, taze yiyecek, yağmur

- Köprüüstü yeniden: açık gri çelik perde, 5 büyük cam (güneşlik perdeleri, silecekler), boydan boya seyir konsolu (iki radar, elektronik harita, otopilot, düğmeler, makine kolları, telgraf, dümen, telsiz ahizeleri, manyetik pusula), tavan gösterge konsolu, yüksek kaptan koltuğu, perdeli harita masası (kâğıt harita, paralel cetvel, lamba, seyir defteri), telsiz köşesi. Ekranlar jeneratörle yanar.
- Baca logosu: yalnız "A" işareti ve kavisi, beyaz zemin yok, bordanın lacivert tonunda; bacanın kavisli yüzüne oturur (`img/azaleasan_mark.svg`).
- Taze yiyecek birkaç güne yayılır (bir öğünde kalemin en çok %28'i, balığın %55'i).
- Yağmur biraz daha sık ve yağmur suyu işi daha çok su verir (12–20): su yapıcısız ortalama ~31 gün dayanılır (40 tohum).

## 0.29.2

- Direk köşkü, direklerin alt kısmı, mantar havalandırmalar ve vinç tamburları ambar kapaklarıyla aynı soluk, paslı kırmızı tona çekildi.

## 0.29.1 — baca, logo, can salları, sürpriz hediyeler

- Baca gerçekçi: oval ve daralan, kıça yatık gövde (Lathe), taban eteği, kaynak dikişleri, siyah tepe bandı, çember ve ızgara, yağmur şapkalı iki egzoz + jeneratör egzozu, kıç yüzde basamaklar, düdük.
- Bacada Azaleasan logosu: Catch & Capital'deki logodan vektör olarak yeniden çizildi (`www/img/azaleasan_logo.svg`), beyaz daire üstünde iki yanda.
- Can salları: beyaz kapsül, birleşim bandı ve kaburgalar, turuncu kayışlar, eğik çelik beşik, hidrostatik bırakma aparatı, boza halatı, "LIFERAFT 6P" etiketi.
- Bölüm hediyelerinin içeriği gizli ("Sürpriz"); açınca ne çıktığı gösterilir.

## 0.29.0 — koridor, oda kamerası, görevler ve kumanya

- Odalarda birinci şahıs bakış: kamera odanın içinde; tek parmak 360° bakar, iki parmak sıkıştırınca görüş açısı daralır/genişler, iki parmakla kaydırınca oda içinde yürür; çift dokunuş başa döner. Girişte en geniş açı. Yakın kırpma düzeltildi (near 0.04).
- Koridor (yeni bölüm): köşkün içi iki kat. Alt kat: salon, makine, kuzine, güverte çıkışı, yukarı merdiven; üst kat: kaptan kamarası, mürettebat kamaraları, duş/WC, köprüüstü merdiveni. Kapı düğmeleri ilgili bölüme götürür.
- Güvertede yürüyüş: görev alan tayfa güverteden kapıya/merdivene yürür, kapı açılır, içeri girer; odadan dönen de kapıdan çıkar. Merdivenlerde gerçekten tırmanır (1. kat, köprü kanadı). Baş kasarada ambar kapısı.
- Köprü kanadında sigara molası (sigara + duman).
- Görevler sekmesi (eski Jurnal): kayıtlar kaldırıldı; bölüm hediyeleri (30/60/90/119. gün; mazot yalnız burada); görev kartları sadeleşti.
- Ekonomi: başlangıç mazotu %90, jeneratör 3,5/gün, su yapıcı 0,5 yakıt ve 6–9 su; düzenli görevlerde mazot yok. Balık 3–6 birim; taze yiyecek ihtiyacın %80'ine kadar önce yenir; soğuk oda kapalıyken tuz varsa balık daha geç bozulur.
- Kumanya: özet kartları (yiyecek/su/yakıt/temizlik), "Azalanlar" (dünkü sabaha göre günlük düşüş ve kaç gün kaldığı), yeni erzak (yumurta, kuru fasulye, nohut, beyaz peynir, zeytin, salça, tuz) ve temizlik malzemesi (sabun, tuvalet kâğıdı, deterjan, çamaşır suyu, sünger). Temizlik malzemesi biterse moral ve sağlık düşer; ambar temizliği deterjan ve çamaşır suyu harcar.
- `tools/survive.mjs`: yalnız gemideki kaynaklarla hayatta kalma senaryoları.

## 0.28.3 — demirde gemi, ayrıntılı dış görünüş ve odalar

- Gemi demirde: sancak çapası denizde; zincir ırgattan stopere, güverte borusundan bordadaki loçaya ve oradan baklalarıyla suya iner (InstancedMesh). İskele çapası yuvasında. Eski ince zincir çizgisi ve kıçtaki ince halat kaldırıldı.
- Baş üstü: ırgat (zincir göbekleri, fren tamburları ve volanları, ırgat başları, motor), stoperler, zincir boruları, babalar, loçalar, fener direği (demir feneri, demirli gemi işareti siyah top, çan).
- Direkler: tırmanma basamakları, makaralar, yük projektörleri, direk fenerleri, kargo vinçleri.
- Köprüüstü: camlar saydam; arkasında konsol, ekranlar, dümen, koltuklar görünür. Yan kapılar, silecekler, pusula güvertesi trabzanı, manyetik pusula, düdük, ikinci projektör.
- Kıç: babalar, makaralı loçalar, palamar ırgatı, halat kangalları.
- Odalar: ön duvar ve tavan ayrıntıları (postalar, yangın planı levhası, tavan panelleri, menfez) + köprüüstünde GMDSS konsolu, kanepe, fener paneli, tavan göstergeleri; kaptan kamarasında gardırop, halı, sandalye, tablo; salonda buzdolabı, mikrodalga, davlumbaz, evye, üst dolaplar, saat; makinede tezgâh, alet panosu, variller, gösterge panosu, vanalar; ambarda kapak altı kirişleri, sızan ışık, ikinci merdiven.

## 0.28.2 — ambar kapakları, salon yolları, oda ışığı

- Ambar kapakları yeniden: iki ambar ağzı (direkler arası ve direk köşkü–köşk arası), braketli mezarna, flanş, kliitler, 4'er katlanır panel (enine/boyuna kuşaklar, etekler, conta, menteşe topuzları), hidrolik silindirler, "No.1/No.2 HOLD" yazıları; parçalar tek geometride birleşik.
- Salonda masa/bank içinden geçilmez: oda `route()` ile bank arkası koridordan dolaşılır; masanın ucundaki dolaşma noktası kaldırıldı.
- Odalardaki karakterler oda ışığıyla (roomU) aydınlanır, artık karanlık görünmez.

## 0.28.1 — ayarlar, ses, deniz durumu, odalar

- Ayarlar mobil oyun tarzında: üstte göze çarpan Tam Sürüm kartı, ses/titreşim için büyük düğmeler; Tanılama kaldırıldı.
- Müzik ve ortam sesi kesilmez: iOS ses bağlamı durursa bekçi yeniden başlatır, gerekirse baştan kurar.
- "Kararı geri al" seçeneği kaldırıldı.
- Deniz durumu günlük: çarşaf / hafif / orta / fırtına (çoğu gün sakin; hikâye ilerledikçe ve gövde zayıfladıkça fırtına artar, fırtına gövdeyi biraz yorar). Sabah raporunda yazar; çarşaf denizde gemi kıpırdamaz.
- Deniz ufka kadar kesintisiz (yakın ızgaranın dışında aynı gölgelendiricili halka).
- Odalarda kamera oda içinde kalır, ön duvar ve tavan eklendi, geniş açı: her yöne dönüşte oda ekranı doldurur.
- Pruvadaki gemi adı gövde kavisini izler; giriş görseli geminin tamamını gösterir; Yaşar'ın kuzine noktası tezgâhın önüne alındı.
- Akşam saatinde açık görev varsa buton pasif görünür ("Açık görevler var · süre"), dokununca açıklama gelir.

## 0.28.0 — gün içi saat, MV Azaleasan

- "Günü bitir" yerine **Zamanı ilerlet**: her basışta saat 45–150 dk rastgele ilerler (06:00 → 18:00), arada olay/tartışma çıkabilir.
- Akşama geçmek için: bekleyen olay yok, **süren iş yok** (iş bitmeden akşam olmaz), herkes günde en az bir görev almış.
- 12 görev (Rıza: jeneratör, su yapıcı, bakım · Hamdi: temizlik, boya · Yaşar: yemek, ekmek · Levan: balık, ağ · Deniz: yağmur suyu, telsiz, vardiya).
- Yağmur suyu yalnız yağmurda; gece yağarsa kaptan tayfayı uyandırıp gönderebilir (moral cezası).
- 38 tarihli olay (3–118. günler; 20. gün Yaşar güvertede çıplak, 40. gün tartı/kilo kaybı, 100. gün…).
- Gemi kimliği sabit: MV Azaleasan, IMO 7704277, bağlama limanı İstanbul, Class A AIS, Dry Cargo / General Cargo Ship, 93,3 × 13,75 m; giriş ekranında gemi kartı (`www/js/ship.js`, `img/ship_intro.jpg`).
- Dış görünüş referans fotoğraflara göre: lacivert borda, yüksek kırmızı karina, pas kırmızı güverte/ambar kapakları, kırmızı-beyaz iki bumba direği (öne/arkaya yatık bumbalar, çarmıhlar, mantar havalandırmalar), beyaz kafes A-çerçeve radar direği (dönen radar), turuncu-kırmızı baca.

## 0.27.0 — Tam Sürüm, reklamlar, istatistik

- **Tam Sürüm** (`com.azaleasan.demirde.full`, tüketilmeyen, $3,99): ilk 30 gün ücretsiz; 30. günün sonunda kilit ekranı. Satın al / geri yükle (StoreKit 2, `@capgo/native-purchases`). Ayarlar'da da var. `www/js/monet.js`.
- **Ödüllü reklamlar** (Google AdMob, UMP izin formu + ATT): erzak teknesi (Kumanya, günde 1), kararı geri al (kararın ardından 15 sn, oyun başına 3), bir gün geri dön (kötü sonda, oyun başına 1), işi hızlandır (iş kartında, iş başına 1). Tam Sürüm sahibi bunları reklamsız alır.
- **Geçiş reklamı:** yalnız ücretsiz bölümde, 4. günden sonra, en fazla 3 günde bir (günü bitirince).
- **İstatistik** (`www/js/stats.js`, Firestore REST): oyun sonunda "oyuncuların %X'i bu sonla bitirdi" ve "en uzun dayanan kaptanlar". Kurallar `firestore.rules`. Yapılandırma `www/js/build.js` → `firebase`.
- **Derleme ayarı** `www/js/build.js`: `live: false` iken Google test reklamları ve "Test: kilidi aç" düğmesi; mağaza sürümünde `live: true`, gerçek AdMob birimleri ve `ios/App/App/Info.plist` → `GADApplicationIdentifier` gerçek uygulama kimliği.

## 0.26.0 — rehber, ses, kamera

- **Rehber (ilk 3 gün):** hedef öğeyi parlatan ipucu balonları (gemiyi gezme, olay, kart, gerçek zamanlı iş, günü bitirme, akşam payı, mürettebat, kumanya, görevler, bölümler). Ekranı kilitlemez; istenen yapılınca kendiliğinden kapanır. Ayarlar'dan "Rehberi yeniden göster".
- **Ses:** jeneratör uğultusu (makine dairesinde yüksek, başka yerde boğuk), martılar, demir zinciri, olta makarası ve balığın sudan çıkışı, gün sonunda gemi çanı, iş bitince çan, kart/karar/ödül sesleri. Hepsi Web Audio ile üretilir.
- **Kamera:** dokunuşlar hedef değeri değiştirir, kamera yumuşakça gider; bırakınca savrulma. İki parmakla yakınlaştırma, kaydırma ve bükerek döndürme. Odalarda 360° dönüş ve uzaklaşma.
- **Odalar** her kalite ayarında kendi ışık hesabımızla çizilir (iPhone'da karanlık/siyah görünmesin).
- **Köşk:** üst merdivenler köprüüstü kanadındaki sahanlığa çıkar (eskiden ön duvara dayanıyordu); köprüüstü camları gökyüzünü yansıtır; eski siyah cam bandı ve kanat çizgileri kaldırıldı.

## 0.25.0 — 200 kart, kaptanın jurnali

- **200 kart** (TR + EN): her evrenin kendi kartları (`www/js/cards_s1.js` düzen kurma, `cards_s2.js` kıtlık ve gruplaşma, `cards_s3.js` kış ve kriz), oyun boyunca aralıkla dönen gündelik kartlar (`cards_daily.js`: hava, jeneratör, kişilerin dertleri) ve 16 haftalık haber. Kart yazmak için `K(id, konuşan, seçenekler, [tr, en], [sol...], [sağ...])` yardımcısı.
- **Kaptanın jurnali (oyun sonu):** sonuç, dayanılan gün, ortalama güven; kişi kişi son güven ve kimin hangi gün gittiği; en zor kararın ve onları sana en çok bağlayan kararın; istatistikler. "Jurnali paylaş" 1080×1350 bir görsel üretir ve iOS paylaşım menüsünü açar (`@capacitor/share`, `@capacitor/filesystem`).

## 0.24.0 — 120 gün, ilişkiler ve hafıza

- **120 gün:** oyun artık 120. günde biter. Gerilim üç evrede artar (1–30 düzen, 31–80 kıtlık ve gruplaşma, 81–120 kriz): moral kendiliğinden aşınır, balık azalır. Hikâyesi bir kez yaşanan kartlar dışındakiler 24 gün sonra yeniden çıkabilir.
- **Haftalık haberler:** her 7. gün dış dünyadan bir haber (16 hafta): sendika, liman başkanlığı yardımı, ertelenen duruşma, iflas, avukat, basın, armatörün yarım maaş teklifi, açık artırma. Kararlar bayrak bırakır, sonraki haftanın sürümünü ve sonu belirler.
- **İlişkiler (`www/js/social.js`):** her ikilinin -100..100 puanı var. Kayırma, stres ve kavgalar bozar; iyi günler, ortak iş ve barıştırma onarır. Dostların morali birbirine yaklaşır, dostu gemiden giden kırılır. Düşmanlar arasında gece kavga çıkar (kişiye bağlı kart). Hamdi'nin güveni düşükken çevresinde hizip oluşur; iki kişiye ulaşırsa isyan.
- **Hafıza:** her kişi kaptanın kendisini ilgilendiren kararlarını hatırlar (azarlanma, akşam payında atlanma, kavgada karşısında durulma, kollanma, payını verme, söz…). "Nasılsın?" diye sorunca aklındakini söyler; sabah raporunda kahvaltıda söylenir; mürettebat kartında "Unutmadıkları" görünür. Yakın zamanda kırılan kişinin güveni zor kazanılır, kollanan kişininki zor kaybedilir.
- **Sonlar:** Hepimiz eve, Maaşlar ödendi, 120 gün, İsyan, Filikayla kaçış, Karaçarşı, Fırtına, Tahliye, Yalnız kaptan.
- **Denge (`node tools/simulate.mjs`):** rastgele oynayan ortalama ~49. günde çöker; iyi oynayanların yaklaşık yarısı 120. güne herkesle ulaşır.

## Önceki durum: 3D prototip (0.22.0)

Ana ekran 3D koster gemisi (Three.js). Kararlar ve işler gemide görünür; işler gerçek zamanlı sürer.

- **Klasik Türk kosteri görünümü (0.7):** yeşil borda, su hattında kırmızı şerit, kırmızı güverte; beyaz köşk, köprüüstünde kırmızı bant, sarı radar direği ve platformu; pruvada ve köşk önünde sarı bumba direkleri, kalkık bumbalar, tel halatlar ve kancalar; ortada trabzanlı kırmızı mezarna; baş kasara, köşk ve kıçta beyaz trabzanlar; bordada usturmaça lastikleri. İki parmakla yakınlaştırma/uzaklaştırma (güvertede gemiyi bütün olarak görmek için).
- **Gerçekçi görüntü (0.6):** fiziksel gökyüzü (güneş gün saatine göre), gökyüzünden yansıma ortamı, güneş gölgeleri (gemi ve mürettebat), dokulu ve yansımalı deniz, gece yıldızlar. Gemide ve odalarda Poly Haven PBR dokuları (metal sac, eskimiş boya, oluklu sac, laminat, lambri, ahşap); oda lambaları gölge düşürür.
- **Açık deniz:** gemi açıkta demirli. Port Azaleasan ~2 km uzakta ufukta: binalar, konteyner vinçleri, mendirek, deniz feneri (gece yanıp söner), gece şehir ışıkları.
- **Gemi içi (bölüm şeridiyle geçilir):** Güverte, Köprüüstü, Kaptan kamarası, Kamaralar, Salon (ve kuzine), Makine dairesi, Ambar. Odalar ön duvarı açık maket kesiti olarak çizilir.
  - Köprüüstü: konsol ekranları, dönen radar (limanı gösterir), dümen, telsiz (acente olayları burada).
  - Kaptan kamarası: ranza, masa ve jurnal, kasa, lumbuz.
  - Kamaralar: iki katlı kesit, her kişinin adı ve eşyası (Rıza'nın fotoğrafı, Levan'ın bayrağı…). Gece herkes yatağında.
  - Salon ve kuzine: ocak, buhar, soğuk oda; kiler rafı yiyecek stokuna göre dolar/boşalır, su deposu göstergesi.
  - Makine dairesi: durgun ana makine, jeneratör (çalışınca volan döner, ışık yeşil), yakıt tankı göstergesi; jeneratör kapalıyken el feneriyle çalışılır.
  - Ambar: her oyunda rastgele yük (çuvallı çimento, dökme mısır, hurda, inşaat demiri).
  - Jeneratör kapalıyken odalarda yalnız kırmızı acil durum ışığı yanar.
- **Mürettebatın yeri:** gündüz Rıza makinede (jeneratör çalışıyorsa), Yaşar kuzinede, Deniz köprüüstünde, Hamdi ve Levan güvertede; akşam herkes salonda oturur, gece kamaralarında yatar. Olayı olan bölümün şeridinde "!" çıkar; "olay bekliyor" butonu o bölüme götürür.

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

1. Faz 6: Tam Sürüm · Faz 7: yayın

### 0.45.6
- Kilerde yakalanan Levan kaptana bakar; elinde telefon olan Tarık telefonuna bakar.

### 0.45.5
- Tarık: sıvalı kollar (ön kol başka MakeHuman gövdesinden tamamlanır), kol saati, yansıtıcısı yalnız omuz ve kolda olan tulum. Nehir: inci küpe ve serbest saç tutamları.
- Köprüüstü gerçek ölçüye indi: konsol 1,14 m, dümen küçüldü (göbek göz hizasının altında), camlar aşağı doğru büyüdü; dümenin başından ufuk görünür.
- Parmak yoldayken kayan iş işareti dokunuşu kaybetmez (`aimedMark`, `bindAim`); gözcü: `dokunus.py`.

### 0.45.4
- Tarık'ın portresi geldi: 3D yüz, kıvırcık saç, sakal ve lacivert tulum (`agiz.py` portredeki gülen ağzı model için kapatır → `build.py KAYNAK tarik`).
- Gece kartında adı geçen eşya gerçekten elde: Tarık'ın telefonu, Levan'ın konservesi ve şişesi, Rıza'nın sigarası (`NIGHT_TOOL`). `gece_kartlari.py` bunu da denetler (`ESYA`).

### 0.45.3
- Nehir'in portresi geldi: 3D yüzü portreye göre biçimlendi, beyaz zabit gömleği, yaka ve üç şeritli apolet (`tools/crew/extra.py KAYNAK nehir`, ölçüler `faces.py`).

### 0.45.2
- Odalarda göz yüksekliği güverteyle aynı (`EYE_H`, mürettebatın göz hizası; önce 1,9–2,2 m gibi duruyordu), odaya girince bakış neredeyse düz (`ROOM_PITCH`). Köprü ve salonun başlangıç yeri/yönü buna göre değişti.
- Kıç güverteden öne gelen kişi köşkün içinden geçmez: kıç köşeler yürünür, orta kat kapısından çıkan köşeyi dolaşır (`deckPath`). Sandalyeye giden, yerinin yanına oturmaz.

### 0.45.1
- Kısa boylular minderin içine gömülmeden oturur (`SIT_Y`); paspas ve süpürge göğüs hizasında tutulur.
- İş işaretleri dar ekranda üst üste binmez; yapılabilecek işler önce yer bulur (`placeMarks`). Yeni gözcü: `isaretler.py`.
- Yolu iş başındaki biri kapatmışsa öbür yandan dolaşılır (`yieldStep`, `mainPath(a, b, avoid)`); iskandil ana güvertenin kıçında, yağmur brandası ambarın kıç ucunda yapılır; böylece iki yan geçit aynı anda kapanmaz. Dörtten çok iş sürerken sayaçlar iki sütuna iner. Yağmurda boya ve güverte yıkama çıkmaz. Yeni gözcü: `hepbirden.py`.

### 0.45.0 (kaptanla birlikte 8 kişi)
- Yeni mürettebat: **Nehir** (1. Zabit) ve **Tarık** (Gemici); kişilikleri senaryodan, olay örgüsü oyunun kendisinden. Kartları `www/js/cards_new.js`, gece olayları `nights.js`, kamaraları `interiors.js`.
- Yeni işler: harita (`chart`), tank iskandili (`sound`), güverte yıkama (`wash`), bulaşık (`dishes`). Kişi başı tüketim ve başlangıç kumanyası yeni sayıya göre ayarlı; eski kayıtlar açılırken tamamlanır.
- Modeller `tools/crew/extra.py` ile CC0 MakeHuman gövdelerinden; portreleri şimdilik modelden çizim. Gerçek portre gelince `faces.py` + `build.py` ile yapılır.
- Gece ve gündüz olayı açılınca kaptan olaydaki kişilere döner (`focusCast`); `gece_kartlari.py` kişilerin ekranda göründüğünü, `gorev.py` elin yüze değmediğini de ölçer.

### 0.44.1
- Oyunun adı **Dead Anchor** (bundle kimliği `com.azaleasan.demirde` aynı kalır).
- Dış merdiven tek kişilik sıra ile kullanılır, kapıdan sırayla çıkılır (`stairHold`, `doorT`); oturan önce masaya döner. Gözcü: `merdiven.py`.

### 0.44.0
- İşler (`www/js/work.js`): her işin aleti elde, kollar alete göre; kartta yazan neyse o yapılır. Yeni iş eklenince `work.js` ve `tools/gozcu/gorev.py` tablosu birlikte güncellenir. "Olta ve ağ tamiri" → "Olta tamiri".
- Makine dairesine tatlı su yapıcı eklendi; tezgâh gerçek boyuna indi. İş başlatınca görüş işin yapıldığı yere döner.
- Güverte: mezarna daraldı, yan geçitler genişledi; iki ambar arasındaki havada duran kutu, güverteye oturan vinç köşkü oldu (`DECK_BLOCK`).
- Mürettebat: eşyadan ve küpeşteden kol payı bırakır (`crewNav`), birbirine değmez (`separate`), dar yerde yol verir (`yieldStep`). Odadan çıkarken oyuncu ayrılırsa kapıda donup kalmaz.
- İş işaretleri isim etiketlerini kapatmaz (`tagRects`).
- Gözcüler: `gorev.py`, `govde.py`, `kalabalik.py`, `karsilasma.py`; oynayan sanal oyuncu başlattığı işin yanına gidip bakar.

### 0.43.0
- Masada oturuş (`www/js/table.js`, `pose.js`): eller hesapla yerleşir; çay bardağı gerçekten tutulur, dudağa gelir, tabağına bırakılır. Eller tablanın üstünde kalır. Yaşar bir eliyle sigara, öbürüyle çay içer.
- Olta iki elle kavranır; ayakta içilen sigara dudağa gelir.
- Bakışlar (`talkStep`, scene.js): biri konuşur, dinleyenler ona, o muhatabına bakar; gece kartında konuşan kaptana bakar.
- Sanal oyuncu: `tools/gozcu/temas.py` el-eşya temasını, masaya giren bedeni ve bakış açısını ölçer; `tools/player` bunu 120 gün boyunca her adımda yapar.

### 0.42.1 (yeni simge)
- Uygulama simgesi: geminin son hâli, yazısız (`tools/logo`: çekim ve renk betikleri).

### 0.42.0 (mürettebat portrelerine benziyor)
- `tools/crew/build.py`: beş karakterin yüzü portrelerdeki ölçü noktalarına (`faces.py`) göre biçimlenir, portre dokusu yüze işlenir; Rıza'nın kır sakalı, Hamdi'nin bıyığı, Levan'ın sakalı ve beresi, Deniz'in apoletleri, kıyafetler ve beden yapıları kişiye özeldir. Kaynak: Catch & Capital'daki MakeHuman (CC0) gövdeleri. Portre değişirse noktalar yenilenip betik yeniden çalıştırılır.

### 0.41.0 (gözcüler, köprü cihazları, gece olaylarının saati)
- `tools/gozcu`: oyunun söylediği ile gösterdiğini karşılaştıran denetimler (metin, gece kartları, eşya, davranış, göz turu).
- Gece olayının saati, yeri ve kişileri `www/js/nights.js` tablosunda; üstteki saat ve duvar saatleri buna uyar, sahne olayın yerinde açılır. Gece havası olaydan önce belirlenir. Gündüz kartlarında akşam/kahvaltı gibi saate bağlı anlatımlar düzeltildi; jeneratör, su ve çay kartları yalnız durum uyunca gelir, uymaz olunca kalkar.
- Köprü: 1970'lere uygun radar, kâğıtlı iskandil, telsiz yön bulucu (kendi tasarımımız); tek makine telgrafı; ızgara ve koltuk ayrıldı.
- Yaşar: yeni önlük ve şapka (`www/js/chef.js`), işi yokken salonda oturup sigara ve çay içer. Salonda kimse boş yere ayakta durmaz.
- Odalarda oyuncu ve mürettebat eşyanın içinden geçmez (`roomNav`). Kıç güverte 2 birim uzadı, kıç merdivenlere çıkılıyor. Güvertede babaların içine girilmez.
- Gece denizdeki beyaz dikdörtgenler (yıldızların yansıma küpündeki lekeleri) ve küpeştede parlayan çizgi giderildi; makine dairesine sac tavan, havada duran eşyalara askı/mil eklendi.

### 0.40.0 (kıç güverte, mürettebat yolları, köprü)
- Alt köşk daraltıldı (yarı en 2.3): iki yandan kıça, arkadan karşıya yürünür. Kıç güverte düz (`DECK`).
- Mürettebat ana güvertede ızgara üzerinde yol bulur (`mainPath`, `crewFree`); kaçınma ve itişme engelin içine sokmaz. Üst merdivenin dibi dolaşılır.
- İsimler: `nameTag`/`nameTags` (başın üstünde, mesafeyle kaybolur).
- Köprü: `telegraphMat`, `vhfRadio` (kendi tasarımımız, Azaleasan), `fullAshtray`. Yangın planı kaburga ve eşyadan kaçar (`planX`).

### 0.39.0 (camlar, kapılar, yürüyüş)
- Odaların camları gerçek açıklık: `findPortal`/`drawPortal` (scene.js) güverte sahnesini oyuncunun gözünden, yalnız camların ekrandaki alanına çizer; `windowGlass` (interiors.js) duvarı deler. Odanın gemideki yeri `scene.userData.view`.
- Kapı yeri `doorZ`; kapı ve tabela önünden kaburga/boru/eşya geçmez. Dış kapılar kasalı, menteşeli, lombozlu; köprü kanadındaki korkuluk kapının önünden kalktı.
- Aynı düzlemde titreyen yüzeyler ayrıldı (fırın, süpürgelik–kapı kasası, ambar tavanı, ambar kapakları).
- Baş tarafa yürüyüş: 1 no'lu ambar ağzı kısaldı, ırgat daraldı, küpeşte payı `SIDE`.

### 0.38.0 (mazot ve bekleme)
- Mazot artık görev ödüllerinden de gelir (`d_cards`, `d_talk`, `d_engine`, `w_jobs`, `w_talk`). Jeneratör ancak bir günlük mazot (`FUEL_DAY`) varsa çalışır; Kumanya eksik miktarı gösterir. Mazot ya da Rıza yoksa "jeneratör açık" görevi verilmez.
- İş süreleri: balık 20→12, temizlik 15→10, boya 12→9, su/yemek/yağmur/vardiya 10→8, ağ 10→7 dk.
- 0.38.1: izmarit atılırken `_hp` tanımsız hatası; kayan işarete dokunuş kaçıyordu (`bindMark`, touchend); küçük ekranda sayaç kartın kapatma düğmesini örtüyordu.
- Denge ölçümü: `tools/player/oyun_200.py` JENERATÖR satırları.

### 0.37.0 (sanal oyuncu)
Oyun, `tools/player/oyun_200.py` ile telefonda oynar gibi denenir (sanal-oyuncu becerisinin `robot_web.py` aracıyla):
`TIP=ozenli GUN=200 python3 robot_web.py www --oyun tools/player/oyun_200.py --out /tmp/rapor --sure 14000 [--ekran se|ipad] [--dil en-US]`

| Bulgu | Düzeltme |
|---|---|
| İş işareti görüş dışında kalıyor, tam tur dönünce bile bulunamıyor | İşaretler ekran kenarında okla bekler, hep dokunulabilir |
| Bölüm şeridi günde 8–9 kez kaydırılıyor | 7 bölüm kaydırmasız sığar |
| Moral, sağlık, gövde 5. günden sonra 97–100'de sabit | Azalan getiri (`gain`), evreye göre günlük aşınma |
| Tayfayı gönderen / oyunu bitiren seçim bunu söylemiyor | Seçimin altında "… gemiden ayrılır" / "Oyun burada biter" |
| Kumanya ve Görevler sayfası ortadan açılıyor | Sekme hep baştan açılır |
| "Görev bekliyor" düğmesi joystick'e biniyor; reklam düğmesinde yazılar bitişik; sayaç ve rehber düğmeleri küçük; rehber metni eski | Düzeltildi |
| Geçiş reklamı akşam kartı açıkken, dokunuşun üstüne geliyor | Gece → sabah arasında, dokunuşun hemen ardından (0.37.1) |

### 0.36.0
- Başarım: görünmeyen yerleşik gölgeler kapatıldı ve durağan parçalar birleştirildi (`batch.js`): güvertede ~1.040 → ~100, odalarda ~400–870 → ~15–40 çizim. Hareket eden/gizlenen parça kendiliğinden birleşimden çıkar. Manzara gölgelendiricileri arka planda derlenir.
- Görüntü: fotoğraf dokuları (ahşap, metal, boya, saç…) ilk kez gerçekten görünüyor (geç yüklenen doku türetilmiş malzemeye takılmıyordu; `tex.js` parlaklığı dengeler). `shade.js`: yükseklik haritasından yumuşak gölge, köşe koyulaşması, tavan lambalarının yakın ışığı; kişilerin ayağında temas gölgesi; yuvarlak parçalar pürüzsüz. Gölgeler yalnız Yüksek ayarda.
- Bağlılık: kaçak takasta habersiz son yerine uyarı ve riskli seçim kartı; ilk 3 gün işler kısa (%20/%35/%65); 1, 3 ve 7 gün sonra hatırlatma (Ayarlar'dan kapanır).

### 0.35.3 (denetim)
- Kurgu: gemiden ayrılan tayfanın adı geçen kartlar artık gelmez; `d_idle` en erken 12 günde bir; "idare et" türü kararların sonucu (jeneratör arızası, fırtına) her seferinde gelir (1. gün arızası bunları kalıcı olarak kapatıyordu); kartla verilen emir kişi meşgulse sıraya girer; ayrılanın dostlarına ceza iki kez uygulanmaz; oylama ve kavga metinleri düzeltildi.
- Arayüz: kart açıkken joystick gizli (sol düğmenin dokunuşunu alıyordu); Gövde ve Nakit Kumanya'da görünür; parası yetmeyen seçenek kapalı.
- Sağlamlık: 12 işin hepsine bildirim (önceden yalnız 3); kayıt cihaz dosyasına da yedeklenir; saat geri alınınca iş takılmaz; yeni oyunda eski sahne bellekten atılır; `__dbg` uygulamada kapalı; Firestore kuralları sıkılaştırıldı.

### 0.35.2
- Birinci şahısta parmakla bakış düzeltildi: parmak sağa → sağa, yukarı → yukarı bakılır (önceden ters dönüyordu). Kuşbakışı görünüm aynı.
- Güvertenin her yeri yürünebilir: ana güverte, baş kasara (iki yanda yeni merdivenle), köşkün 1. katı (önü, iki yan geçidi, arkası), köprüüstü kanatları (dış merdivenlerle) ve kıç güverte (1. kat arkasından iki yanda yeni dik iskeleyle; palamar ırgatı ve babaların yanı). Merdivenlerde göz yüksekliği basamaklarla yükselir; kat kenarından düşülmez, duvarlar ve donanım geçilmez.
- Baş kasara kapıları merdivenlere yer açmak için içe alındı; 1. kat arka trabzanında iskele ağızları açıldı.

### 0.35.1
- Sigara görünür oldu: Catch & Capital'deki sigara (beyaz gövde, turuncu filtre, kızaran kor ve kül) sağ elde işaret ve orta parmak arasında; el ağza gidince sigara ileri döner, nefes çekerken kor parlar. Kordan ince duman yükselir, ara ara ağızdan duman üflenir. Sigara içme hareketi yapan herkes (güverte, köprü kanadı, odalar, olta molası) sigarayı taşır.

### 0.35.0
- Odalardaki tüm eşyalara ince yüzey dokusu: ahşapta damar, metalde fırça izi, kumaşta dokuma, deride gözenek, boyada hafif pürüz, seramikte çok hafif doku. Malzemenin türü renginden ve yüzeyinden otomatik seçilir (yeni eşyalara da kendiliğinden gelir); dokular hafif kabartmalı, ışığı yakalar. Kendi çizilmiş dokusu olan yüzeyler (duvar panoları, etiketler, harita) olduğu gibi kalır.
- Kutu biçimli eşyaların kenarları hafifçe yuvarlatıldı. Güverte ve gemi dışı değişmedi; "Basit" grafik ayarında dokular kapalı.

### 0.34.2
- Baş (pruva) düzeltildi: alt su hatları baş bodoslamaya doğru yanlış yönde kayıyordu, burun küt görünüyordu. Artık iki borda baş bodoslamada keskin bir V/üçgen olarak birleşiyor; oyun sahnesi, giriş ekranı fotoğrafı ve uygulama ikonu yenilendi.

### 0.34.1
- Joystick sol altta sabit (kullanılmazken yarı saydam); "Günü bitir/olay" düğmesi yürürken sağa kayar, sol alttaki "Koridor/Aşağı in" düğmeleri joystick'in üstünde; ambar seçici sağ altta.
- Ekranın sağının kayması düzeltildi: uzun bildirim tek satırda taşıp sahne katmanını kaydırıyordu (bildirim artık çok satırlı, katman kaydırılamaz).
- Giriş ekranı: İngilizce alt başlık iki satıra sığıyor; cinsiyet seçiminde erkek/kadın figürleri.
- İngilizce "1 event waiting" tekil/çoğul düzeltmesi.

### 0.34.0
- Kaptanın gözünden yürüyüş: güverte dahil her yerde birinci şahıs. Sol alttan parmağı sürükleyince sanal joystick çıkar ve yürünür (hafif adım sallantısıyla); ekranın geri kalanında sürüklemek etrafa baktırır, iki parmak yakınlaştırır. Güvertede ambar kapakları, direk köşkleri ve küpeşteler geçilmez. Güvertede sağ altta "Kuşbakışı / Yürü" geçişi var.
- Güvertedeki işe dokununca (yürüme modunda) kaptan işin yanına gelip ona bakar.
- Koridorda kapı etiketleri çakışmıyor: üst üste gelenlerden yakındaki görünür, yaklaştıkça diğerleri çıkar.
- Giriş ekranında dönen gemi yerine kutuyu tam dolduran sabit bir fotoğraf (pruvadan 3/4 görünüm).

### 0.33.1
- Giriş ekranı tek ekranda, kaydırmasız: üstte başlık ve dil seçimi (sol üst logo kaldırıldı), ortada büyük dönen gemi ve kısa künye, altta tek satırda kaptan adı · cinsiyet (♂/♀) · ülke (bayrak), altta büyük "Başla" düğmesi.
- Dönen gemi akıcı: 96 kare (3,75°) iki sayfada, tuvale çiziliyor ve komşu kareler harmanlanıyor; geminin tamamı her açıda görünüyor.

### 0.33.0
- Onaylanan oda önerileri oyunda:
  - Kamaralar: sol duvar boyunca yalpa tahtalı ranza (çekmece, okuma lambası, perde), çelik dolap, enine masa ve sandalye, aynalı lavabo, askıda tulum ve çizme, pirinç lomboz; battaniye/perde rengi kişiye göre, kişisel eşyalar korunuyor.
  - Kaptan kamarası: yeşil deri üstlü maun masa ve lamba, deri döner koltuk, Chesterfield kanepe, kenar raylı sehpa, pirinç çubuklu kitaplık, barometre ve saat, gemi tablosu, kasa, halı, yatak.
  - Köprüüstü: yüksek döner kaptan koltuğu, çekmeceli harita masası (lamba, pergel, cetvel), tavandan gösterge paneli.
  - Makine dairesi: 6 silindirli ana makine (izoleli egzoz, turbo), kumanda konsolu, sarı korkuluklar.
  - Ambar: kalas yığınları, eski paletler, branda, halat kangalı, bağlama zinciri, sintine ızgaraları (2. ambarda farklı yerleşim).
- Kamaraya girince ilk görüntü ranzaya bakıyor.
- Uygulama ikonu ve giriş ekranı logosu: çapa yerine MV Azaleasan (pruvadan 3/4 görünüm), altta altın "120" ve "DAYS AT ANCHOR".

### 0.32.0
- Birebir konuşmalar bağlama göre: hastalık, açlık, yarım pay, dostunun gidişi, düşmanlığı, son günler, haksız azardan sonraki küslük; aile sorusuna kırgınken "şimdi değil", kiler boşken söz verince "söz karın doyurmaz", hasta ya da açken payını paylaşınca daha büyük etki.
- Salon ve kuzine yeniden: deniz raylı ocak, davlumbaz, çaydanlık ve ince belli bardaklar, evyeli tezgâh, raylı tabak rafı, eski buzdolabı, servis pencereli bölme, muşamba örtülü sabit masa ve döner sandalyeler, tüplü televizyon, ilan panosu, saat. Kiler rafı ve su göstergesi korunuyor.
- Diğer odalar için ekipman önerileri `tools/proposal` altında (oyuna eklenmedi, onay bekliyor).

### 0.31.1
- İş kartında "Acele ettir" kaldırıldı; süre yalnız reklam izleyerek yarıya iner.
- Kaptan kamarasında kameranın önünü kapatan gardırop köşeye alındı; odalarda kamera duvardan biraz içeride başlar.
- Köprüüstü: harita masasının perdesi kaldırıldı; duvar, zemin ve tavan diğer odalar gibi eski dokuda, kahverengi tonda.
- Köşk kapıları ön yüzden alındı, iskele ve sancak yan duvarlarına taşındı (ana güverte ve 1. kat); yürüyüş yolları buna göre.
- Aşçı Yaşar salonda beyaz önlük ve aşçı şapkasıyla; salondan çıkınca çıkarır.
- Azarlama: son 2 günde kusuru (kavga, sarhoşluk, kaza) yoksa haksız sayılır; kişi itiraz eder, güveni daha çok düşer, diğerleri de bozulur. Bir haftada 3 haksız azarda ertesi gün Rıza herkes adına konuşur (yeni kart).

### 0.31.0
- Dokunma düzeltmesi: işaretler, iş sayaçları ve "Zamanı ilerlet" düğmesi içerik güncellenirken dokunuşu yutuyordu; artık tek basış yeter.
- Balık tutma: işe dokununca kamera kıç taraftan Levan'ı gösterir, işaret başının üstünde; kova ve olta takımı ambar mezarnasının dışına alındı. Ara ara kamışı küpeşteye dayar, mezarnaya oturup sigara içer, izmariti yere atıp oltaya döner.
- Çarpışma önleme: yürüyen karakter önündekini sağından dolaşır, iç içe geçenler ayrılır; duran iki kişi üst üste gelirse boştaki kenara çekilir.
- İskele merdiveninin dibindeki halat kangalı kaldırıldı.
- İki ambar: ambarda "1. Ambar / 2. Ambar" seçici; 2. ambar ayrı (daha kısa) bölüm.
- Yıpranma: 15 günde bir kademe. Boya kirlenir, duvar/tavanda kir ve pas akıntısı, güverte/ambar/makinede yağ-mazot lekeleri; ~80. günden sonra koridor ve odalarda örümcek ağları, ambarda 20. günden itibaren ağlar ve örümcekler. Test için `?wear=0..7`.

### 0.30.1
- Geminin baş tarafındaki gri şerit düzeltildi.
- Kumanya'da erzak teknesi (reklam izle) kartı en üste alındı.
- Köprüüstü yeniden ahşap ve daha geniş: maun kaplama, klasik dümen, pirinç pusula, telgraf, sesli borular, CRT radar, saat/barometre, harita masası, flama dolabı.
- Salon, kaptan kamarası ve makine dairesi koridorla aynı eski dokularda (ambar hariç).
- Her odada "Koridor" düğmesi: odanın bulunduğu koridor katına çıkar.
- Giriş ekranındaki gemi 72 kare ve kareler arası geçişle akıcı dönüyor.
