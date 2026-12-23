// Günlere bağlı olaylar: belirli günde mutlaka gelir (onDay). Uzun bekleyişin insanlara ne yaptığını gösterir:
// alışkanlıklar, takıntılar, kilo kaybı, tartışmalar, tuhaf anlar. Haftalık haberlerle (7'nin katları) çakışmaz.
import { K } from './cards_s1.js';
const D = n => ({ onDay: n, chainOnly: true });

export const CARDS_DAYS = [
  // Kaçak takasın sonucu: önce uyarı, sonra açıkça riskli bir seçim (habersiz oyun sonu yok)
  K('c_bm_warn', 'radio', { chainOnly: true }, [
    'Sahil güvenlik telsizde: "Geminizden kaçak malzeme takası yapıldığına dair ihbar aldık. Üç gün içinde denetime geleceğiz." Herkes duydu, herkes sana bakıyor.',
    'Coast guard on the radio: "We have a report of illegal trading from your ship. We will come to inspect within three days." Everyone heard. Everyone is looking at you.'],
    ['Şimdi itiraf et, mazotun bir kısmını teslim et', 'Confess now, hand over some of the fuel', { u: -12, t: { all: 2 }, m: -2 }],
    ['"Bizde kaçak yok" de', 'Say "Nothing illegal here"', { m: -3, chain: { id: 'c_bm_raid', in: 3 } }]),
  K('c_bm_raid', 'radio', { chainOnly: true }, [
    'Denetim botu bordaya yanaştı. Bulurlarsa hepinizi götürürler ve bu iş burada biter.',
    'The inspection boat is alongside. If they find it they will take you all, and this ends here.'],
    ['Her şeyi teslim et, cezayı kabul et', 'Hand everything over, accept the fine', { u: -20, c: -10, t: { all: -3 }, m: -3 }],
    ['Sakla: bulurlarsa oyun biter', 'Hide it: if they find it, the game ends', { m: -4, risk: { end: 'blackmarket', p: 0.5 } }]),
  K('dd_03', 'yasar', D(3), [
    'Yaşar salonun duvarına bir menü asmış: "Pazartesi mercimek, salı mercimek, çarşamba sürpriz (mercimek)." Herkes gülüyor.',
    'Yaşar has pinned a menu to the mess wall: "Monday lentils, Tuesday lentils, Wednesday surprise (lentils)." Everyone laughs.'],
    ['Altına imzanı at', 'Sign it', { m: 4, t: { yasar: 3 } }],
    ['"Kumanyayla şaka olmaz"', '"No jokes about the rations"', { m: -2, t: { hamdi: 2 } }]),
  K('dd_05', 'hamdi', D(5), [
    'Hamdi herkesin tıraş olmasını istiyor: "Kendimizi salarsak gemi de salar." Levan sakal bırakmak istiyor.',
    'Hamdi wants everyone shaved: "If we let ourselves go, the ship goes too." Levan wants to grow a beard.'],
    ['Hamdi haklı, herkes tıraş', 'Hamdi is right, everyone shaves', { t: { hamdi: 4, levan: -3 }, m: 1, r: { 'hamdi|levan': -3 } }],
    ['Kimse kimseye karışmasın', 'Let nobody boss anybody', { t: { levan: 3, hamdi: -3 }, r: { 'hamdi|levan': 2 } }]),
  K('dd_09', 'deniz', D(9), [
    'Deniz gece boyunca yıldızları saymış: "Kaptan, her gece aynı yıldız aynı yerde. Biz de aynı yerdeyiz." Gözleri kızarmış.',
    'Deniz spent the night counting stars: "Captain, every night the same star in the same place. And so are we." His eyes are red.'],
    ['Ona sekstant kullanmayı öğret', 'Teach him to use the sextant', { t: { deniz: 6 }, mo: { deniz: 6 } }],
    ['"Uyu, aklını kaçıracaksın"', '"Sleep, or you\'ll lose your mind"', { mo: { deniz: -2 } }]),
  K('dd_11', 'riza', D(11), [
    'Rıza makine dairesine bir sandalye taşımış, artık orada yaşıyor. "Makine beni anlıyor, siz anlamıyorsunuz."',
    'Rıza has carried a chair down to the engine room and now lives there. "The engine understands me. You lot don\'t."'],
    ['Akşam yemeğine çağır', 'Call him up for supper', { t: { riza: 4 }, mo: { riza: 3 }, r: { 'hamdi|riza': 2 } }],
    ['Bırak, orada huzurlu', 'Leave him, he\'s at peace there', { mo: { riza: 2 }, r: { 'riza|yasar': -3 } }]),
  K('dd_13', 'levan', D(13), [
    'Levan güverteye tebeşirle bir satranç tahtası çizmiş, taşları cıvata ve somunlardan. Hamdi ile oynuyorlar; ilk kez gülüşüyorlar.',
    'Levan has chalked a chessboard on deck with nuts and bolts for pieces. He and Hamdi are playing; for the first time they laugh together.'],
    ['Yanlarına çay götür', 'Bring them tea', { r: { 'hamdi|levan': 8 }, m: 2 }],
    ['İşbaşı saatinde mi oynuyorlar?', 'Playing during working hours?', { r: { 'hamdi|levan': 3 }, t: { levan: -2, hamdi: -2 } }]),
  K('dd_16', 'deck', D(16), [
    'Sabah herkes salonda bağrışıyor: biri Yaşar\'ın zulasındaki son çikolatayı yemiş. Kimse üstlenmiyor.',
    'Everyone is shouting in the mess this morning: someone ate the last chocolate from Yaşar\'s stash. Nobody owns up.'],
    ['Herkesin önünde sorgula', 'Interrogate everyone in front of all', { m: -4, t: { all: -1 }, r: { 'deniz|hamdi': -3, 'levan|yasar': -3 } }],
    ['"Ben yedim" de, konuyu kapat', 'Say "I ate it" and close the matter', { t: { all: 3 }, m: 3 }]),
  K('dd_18', 'hamdi', D(18), [
    'Hamdi güverteye bir tahta çakmış: "Kaçıncı gün" yazıyor ve her sabah değiştiriyor. Bugün eli titredi, 18 yerine 81 yazdı.',
    'Hamdi has nailed a board on deck: "Day number" and he changes it every morning. Today his hand shook and he wrote 81 instead of 18.'],
    ['Düzelt, şakaya vur', 'Fix it, make a joke of it', { m: 2, mo: { hamdi: 2 } }],
    ['Tahtayı kaldır', 'Take the board down', { m: -3, t: { hamdi: -4 } }]),
  K('dd_20', 'deck', D(20), [
    'Öğleden sonra Yaşar güvertede çırılçıplak dolaşıyor, elinde kepçe. "Ne giyeyim, kime görüneceğim?" diye bağırıyor. Deniz kıpkırmızı.',
    'In the afternoon Yaşar is walking the deck stark naked, ladle in hand. "What should I wear, who\'s going to see me?" he shouts. Deniz has turned crimson.'],
    ['Battaniye at, yanına otur', 'Throw him a blanket, sit with him', { t: { yasar: 6 }, mo: { yasar: 4 }, m: 2 }],
    ['Gülerek emir ver: "Giyin aşçı!"', 'Order him, laughing: "Get dressed, cook!"', { m: 5, t: { yasar: -1 } }]),
  K('dd_23', 'levan', D(23), [
    'Levan bir martıyı evcilleştirmiş; adını "Kaptan" koymuş. Martı her sabah onun omzuna konuyor. Hamdi küplere biniyor.',
    'Levan has tamed a gull and named it "Captain". It lands on his shoulder every morning. Hamdi is furious.'],
    ['Martıyı mürettebata say', 'Count the gull as crew', { m: 5, t: { levan: 3, hamdi: -3 } }],
    ['Adını değiştirsin', 'Make him rename it', { t: { hamdi: 3, levan: -2 } }]),
  K('dd_25', 'riza', D(25), [
    'Rıza ile Hamdi otuz yıllık bir kavgayı açtı: 1996\'da hangi gemide kim kimin vardiyasını çalmıştı. Sesler yükseliyor.',
    'Rıza and Hamdi have reopened a thirty-year-old quarrel: on which ship in 1996 who stole whose watch. Voices are rising.'],
    ['İkisini de dinle, hakem ol', 'Hear them both out, referee', { r: { 'hamdi|riza': 4 }, t: { riza: 2, hamdi: 2 }, m: -1 }],
    ['"Bu geminin 1996\'sı yok" de', 'Say "This ship has no 1996"', { r: { 'hamdi|riza': -2 }, m: 2 }]),
  K('dd_27', 'deniz', D(27), [
    'Deniz bir günlük tutmaya başlamış ve yüksek sesle okuyor: "27. gün. Kaptan bugün yine kararlı göründü. Belki de değildi."',
    'Deniz has started keeping a diary and reads it aloud: "Day 27. The captain looked determined again today. Maybe he wasn\'t."'],
    ['"Doğru yazmışsın" de', 'Say "You wrote it right"', { t: { deniz: 5, all: 1 } }],
    ['Günlüğü kapatmasını iste', 'Ask him to close the diary', { t: { deniz: -4 } }]),
  K('dd_30', 'yasar', D(30), [
    'Otuzuncu gün. Yaşar son paket makarnayı tutuyor: "Bir ay oldu kaptan. Bunu kutlayalım mı, yoksa ağlayalım mı?"',
    'Day thirty. Yaşar holds up the last packet of pasta: "It\'s been a month, captain. Do we celebrate or do we cry?"'],
    ['Kutlayalım: son makarna', 'Celebrate: the last pasta', { f: -2, m: 7 }],
    ['Saklayalım, kötü güne', 'Save it for a bad day', { m: -2, t: { yasar: 2 } }]),
  K('dd_33', 'hamdi', D(33), [
    'Hamdi pantolonunu bir iple bağlıyor. "Kemerde delik kalmadı kaptan." Herkes birbirinin yüzüne bakıyor: yanaklar çökmüş.',
    'Hamdi is holding his trousers up with a rope. "No holes left in the belt, captain." Everyone looks at each other: cheeks have sunk.'],
    ['Yaşar\'dan kalorili bir yemek iste', 'Ask Yaşar for a hearty meal', { f: -3, hp: { all: 3 }, m: 3 }],
    ['"Hepimiz incelecektik zaten"', '"We were all going to slim down anyway"', { m: 2, t: { hamdi: -2 } }]),
  K('dd_37', 'levan', D(37), [
    'Levan rüyasında annesinin sesini duymuş; bütün gün kimseyle konuşmuyor, sadece Gürcüce şarkı mırıldanıyor.',
    'Levan heard his mother\'s voice in a dream; all day he speaks to no one, just hums a Georgian song.'],
    ['Şarkıyı öğrenmek iste', 'Ask him to teach you the song', { t: { levan: 6 }, mo: { levan: 5 } }],
    ['Kendi haline bırak', 'Leave him to himself', { mo: { levan: -2 } }]),
  K('dd_40', 'yasar', D(40), [
    'Kırkıncı gün. Yaşar bir kantar bulmuş, herkesi tartıyor: Hamdi 9, Rıza 7, Levan 6 kilo vermiş. Yaşar\'ın kendisi 11. Kimse gülmüyor.',
    'Day forty. Yaşar has found a scale and weighs everyone: Hamdi has lost 9 kilos, Rıza 7, Levan 6. Yaşar himself 11. Nobody laughs.'],
    ['Akşam payını artır', 'Increase the evening ration', { f: -4, hp: { all: 4 }, m: 2 }],
    ['Kantarı denize at', 'Throw the scale overboard', { m: 3, t: { yasar: -2 } }]),
  K('dd_44', 'deck', D(44), [
    'Gece Deniz ile Rıza salonda bir sandalye yüzünden kavga etti. Sandalye kırıldı. Asıl mesele sandalye değil, herkes biliyor.',
    'In the night Deniz and Rıza fought over a chair in the mess. The chair broke. It was never really about the chair, and everyone knows it.'],
    ['İkisini ayrı ayrı dinle', 'Hear each of them separately', { r: { 'deniz|riza': 6 }, t: { deniz: 2, riza: 2 } }],
    ['İkisine de ceza: bulaşık', 'Punish both: dish duty', { r: { 'deniz|riza': -2 }, t: { deniz: -3, riza: -3 }, m: 1 }]),
  K('dd_47', 'riza', D(47), [
    'Rıza: "Kaptan, kafamda bir ses var. Makine sesine benziyor ama makine çalışmıyor." Ellerini kulaklarına bastırıyor.',
    'Rıza: "Captain, there\'s a sound in my head. Like the engine, but the engine isn\'t running." He presses his hands to his ears.'],
    ['İki gün işten muaf tut', 'Excuse him from work for two days', { hp: { riza: 6 }, mo: { riza: 4 }, u: -1 }],
    ['"Çalışmak iyi gelir"', '"Work will do you good"', { mo: { riza: -4 }, t: { riza: -3 } }]),
  K('dd_50', 'deck', D(50), [
    'Ellinci gün. Yaşar bir pasta yapmış: un, şeker ve son yumurta tozu. Üstüne kibritten bir "50" dikmiş.',
    'Day fifty. Yaşar has made a cake: flour, sugar and the last egg powder. He has stuck a "50" made of matches on top.'],
    ['Herkes bir dilek tutsun', 'Everyone makes a wish', { f: -2, m: 8, r: { 'deniz|hamdi': 3, 'hamdi|levan': 3 } }],
    ['"Daha 70 gün var" de', 'Say "Seventy more days to go"', { f: -2, m: 2 }]),
  K('dd_53', 'hamdi', D(53), [
    'Hamdi bütün gün kıçta oturup limana bakıyor. "Oradakiler bizi görüyor mu sence kaptan? Görüyorlarsa neden gelmiyorlar?"',
    'Hamdi sits at the stern all day looking at the harbour. "Do you think they can see us over there, captain? If they can, why don\'t they come?"'],
    ['Yanına otur, sus', 'Sit beside him in silence', { t: { hamdi: 6 }, mo: { hamdi: 3 } }],
    ['"Kalk, iş var"', '"Get up, there\'s work"', { t: { hamdi: -2 }, h: 1 }]),
  K('dd_55', 'levan', D(55), [
    'Levan herkesin saçını kesmeye karar vermiş, ama makas kör. Deniz\'in kafası yamalı bohçaya döndü; Deniz ağlamaklı.',
    'Levan has decided to cut everyone\'s hair, but the scissors are blunt. Deniz\'s head looks like a patchwork quilt; he\'s close to tears.'],
    ['Sen de kestir, Deniz yalnız kalmasın', 'Get one too, so Deniz isn\'t alone', { m: 6, t: { deniz: 4 }, r: { 'deniz|levan': 3 } }],
    ['Levan\'ı berberlikten men et', 'Ban Levan from barbering', { r: { 'deniz|levan': -3 }, t: { levan: -2 } }]),
  K('dd_58', 'yasar', D(58), [
    'Yaşar mutfakta tek başına konuşuyor: tencereye, kepçeye, ocağa. "Siz de benim gibi bekliyorsunuz, değil mi?"',
    'Yaşar is talking to himself in the galley: to the pot, the ladle, the stove. "You\'re waiting like me too, aren\'t you?"'],
    ['Mutfakta ona eşlik et', 'Keep him company in the galley', { t: { yasar: 5 }, mo: { yasar: 5 } }],
    ['Deniz\'den onu oyalamasını iste', 'Ask Deniz to keep him busy', { r: { 'deniz|yasar': 5 }, mo: { yasar: 2 } }]),
  K('dd_61', 'deck', D(61), [
    'Sabah güvertede bir yazı: "KAPTAN YALAN SÖYLÜYOR." Boyayla yazılmış. Kimin yazdığını herkes biliyor ama kimse söylemiyor.',
    'On deck this morning, painted words: "THE CAPTAIN IS LYING." Everyone knows who wrote it, nobody says.'],
    ['Herkesi topla, açıkça konuş', 'Gather everyone, speak openly', { t: { all: 4 }, m: -2 }],
    ['Sil, hiç bahsetme', 'Paint over it, never mention it', { t: { all: -4 }, h: 1 }]),
  K('dd_64', 'riza', D(64), [
    'Rıza tırnaklarını yemekten kanatmış. Deniz sargı yaparken Rıza fısıldıyor: "Kızım beni tanımayacak artık."',
    'Rıza has bitten his nails till they bleed. As Deniz bandages them Rıza whispers: "My daughter won\'t recognise me any more."'],
    ['Kızına birlikte mesaj kaydedin', 'Record a message to his daughter together', { t: { riza: 6 }, mo: { riza: 6 }, u: -1 }],
    ['"Güçlü ol Rıza"', '"Be strong, Rıza"', { mo: { riza: -1 } }]),
  K('dd_67', 'deniz', D(67), [
    'Deniz bütün mürettebatın ses kaydını alıyor: "Bir gün bir belgesel olur." Hamdi kameraya küfrediyor.',
    'Deniz is recording everyone: "One day this will be a documentary." Hamdi swears at the camera.'],
    ['Sen de anlat, kayda geç', 'Tell your story, go on the record', { set: 'media', t: { deniz: 5 }, m: 2 }],
    ['Kayıt yapılmasın', 'No recording', { t: { deniz: -4, hamdi: 3 } }]),
  K('dd_69', 'hamdi', D(69), [
    'Hamdi ile Levan güverte yıkama sırası yüzünden yumruklaştı. Levan\'ın kaşı açıldı. Hamdi pişman değil.',
    'Hamdi and Levan came to blows over the deck-washing rota. Levan\'s eyebrow is split. Hamdi is not sorry.'],
    ['Hamdi\'yi kamarasına kapat, bir gün', 'Confine Hamdi to his cabin for a day', { t: { hamdi: -8, levan: 5 }, r: { 'hamdi|levan': -4 }, m: 1 }],
    ['İkisini aynı işe ver', 'Put them on the same job', { r: { 'hamdi|levan': 6 }, hp: { levan: -2 }, m: -2 }]),
  K('dd_72', 'yasar', D(72), [
    'Yaşar kazara kendi zulasını herkese gösterdi: altında bir aile fotoğrafı ve bir mektup var. Mektubu okuyamıyor, gözleri görmüyor.',
    'Yaşar has accidentally shown everyone his stash: underneath, a family photo and a letter. He can\'t read the letter; his eyes are failing.'],
    ['Mektubu sen oku', 'Read the letter to him', { t: { yasar: 8 }, m: 3 }],
    ['Deniz okusun', 'Let Deniz read it', { r: { 'deniz|yasar': 6 }, mo: { yasar: 4 } }]),
  K('dd_75', 'levan', D(75), [
    'Levan kemerinin tokasıyla gemi küpeştesine adını kazıyor: "LEVAN - 75". Altına herkesin adını da yazmak istiyor.',
    'With his belt buckle, Levan is scratching his name into the rail: "LEVAN - 75". He wants to add everyone\'s name below.'],
    ['Herkesin adını yazın', 'Write everyone\'s name', { m: 5, r: { 'hamdi|levan': 2, 'deniz|levan': 2 } }],
    ['Gemi senin değil, boya', 'It\'s not your ship, paint over it', { t: { levan: -4 }, h: 1 }]),
  K('dd_78', 'deck', D(78), [
    'Bugün kimse kalkmak istemedi. Saat onda salonda yalnız Yaşar vardı, o da uyuyordu. Gemi sessiz, sadece zincir gıcırdıyor.',
    'Nobody wanted to get up today. At ten o\'clock only Yaşar was in the mess, and he was asleep. The ship is silent, just the chain creaking.'],
    ['Herkesi uyandır, sabah toplantısı', 'Wake everyone, morning muster', { t: { hamdi: 3 }, m: -1, h: 2 }],
    ['Bugün herkes dinlensin', 'Let everyone rest today', { hp: { all: 4 }, m: 2, t: { hamdi: -2 } }]),
  K('dd_83', 'riza', D(83), [
    'Rıza eski bir radyo lambasını çalıştırdı; uzak bir istasyondan eski bir türkü geliyor. Herkes salona toplandı, kimse konuşmuyor.',
    'Rıza has got an old radio valve working; an old folk song drifts in from a distant station. Everyone gathers in the mess, nobody speaks.'],
    ['Işıkları söndür, dinleyin', 'Turn off the lights, listen', { m: 8, u: -1 }],
    ['Haber kanalını bul', 'Find a news station', { m: 2, t: { riza: 2 } }]),
  K('dd_86', 'hamdi', D(86), [
    'Hamdi bıçağıyla bir tahta parçasından küçük bir gemi oymuş: bu geminin ta kendisi. "Benden sonra kalsın."',
    'Hamdi has carved a little ship from a piece of wood with his knife: this very ship. "Let it outlast me."'],
    ['Köprüüstüne koy', 'Put it on the bridge', { t: { hamdi: 6 }, m: 3 }],
    ['"Senden sonra" deme', 'Tell him not to say "outlast me"', { t: { hamdi: 3 }, mo: { hamdi: 3 } }]),
  K('dd_89', 'deniz', D(89), [
    'Deniz, kaptanın kararlarını tahtaya yazıp "doğru / yanlış" diye oylatıyor. Hamdi bayağı eğleniyor.',
    'Deniz is writing the captain\'s decisions on a board and holding a "right / wrong" vote. Hamdi is enjoying it a lot.'],
    ['Katıl, eleştirileri dinle', 'Join in, hear the criticism', { t: { all: 4 }, mo: { deniz: 3 } }],
    ['Tahtayı sil: "Burası mahkeme değil"', 'Wipe the board: "This is not a court"', { t: { deniz: -5, hamdi: -3 }, r: { 'deniz|hamdi': 3 } }]),
  K('dd_93', 'yasar', D(93), [
    'Yaşar yarım çuval unu "kar" diye güverteye serpti, kar yağmıyordu. Sonra oturup ağladı. Un gitti.',
    'Yaşar scattered half a sack of flour over the deck "as snow". It wasn\'t snowing. Then he sat down and cried. The flour is gone.'],
    ['Ona sarıl', 'Hug him', { f: -2, t: { yasar: 6 }, mo: { yasar: 4 } }],
    ['Kileri artık Hamdi yönetsin', 'Hamdi runs the pantry from now', { f: -2, t: { yasar: -6, hamdi: 4 }, r: { 'hamdi|yasar': -4 } }]),
  K('dd_96', 'levan', D(96), [
    'Levan son oltasıyla dev bir levrek tuttu. Herkes güvertede bağırıyor, Hamdi bile Levan\'ı kucakladı.',
    'With his last line Levan has caught a huge sea bass. Everyone is shouting on deck; even Hamdi hugs Levan.'],
    ['Ziyafet: herkese', 'A feast for everyone', { f: 4, fKind: 'fish', m: 8, r: { 'hamdi|levan': 6 } }],
    ['Tuzla, sakla', 'Salt it, keep it', { f: 6, fKind: 'fish', m: 2 }]),
  K('dd_99', 'deck', D(99), [
    'Doksan dokuzuncu gün. Biri salonun duvarına "1" yazmış: "Yüze bir kaldı." Altına birisi "Sonra?" diye eklemiş.',
    'Day ninety-nine. Someone has written "1" on the mess wall: "One to go till a hundred." Below, someone has added: "And then?"'],
    ['Yüzüncü gün için plan yap', 'Plan something for day one hundred', { m: 5, set: 'day100' }],
    ['"Sonra da devam" yaz', 'Write "And then we go on"', { m: 3, t: { all: 2 } }]),
  K('dd_100', 'yasar', { onDay: 100, chainOnly: true, need: 'day100' }, [
    'Yüzüncü gün! Yaşar kalan her şeyi tencereye attı, Levan bir çorba kasesine mum dikti. Rıza jeneratörü bir saatliğine çalıştırdı, müzik çalıyor.',
    'Day one hundred! Yaşar threw everything left into the pot, Levan stuck a candle in a soup bowl. Rıza ran the generator for an hour; music is playing.'],
    ['Dans et', 'Dance', { m: 10, f: -3, u: -2, t: { all: 3 } }],
    ['Bir konuşma yap', 'Give a speech', { m: 6, t: { all: 5 } }]),
  K('dd_104', 'hamdi', D(104), [
    'Hamdi sabah herkesi topladı ve özür diledi: "Bu dört ay hepinize sert davrandım. Ben de korkuyordum."',
    'Hamdi gathered everyone this morning and apologised: "These four months I\'ve been hard on all of you. I was afraid too."'],
    ['Elini sık, herkesin önünde', 'Shake his hand in front of all', { t: { hamdi: 6 }, r: { 'deniz|hamdi': 8, 'hamdi|levan': 8, 'hamdi|yasar': 5 } }],
    ['Sessizce başını salla', 'Nod quietly', { r: { 'deniz|hamdi': 4, 'hamdi|levan': 4 } }]),
  K('dd_107', 'riza', D(107), [
    'Rıza dişini kendi kerpeteniyle çekti. Kimseye söylemedi; Deniz kanlı bezi çöpte buldu.',
    'Rıza pulled his own tooth with his pliers. He told no one; Deniz found the bloody rag in the bin.'],
    ['Ona ağrı kesicinin sonunu ver', 'Give him the last painkillers', { hp: { riza: 6 }, t: { riza: 5 } }],
    ['"Neden söylemedin?" diye kız', 'Scold him: "Why didn\'t you tell me?"', { t: { riza: -3 }, hp: { riza: 2 } }]),
  K('dd_110', 'deniz', D(110), [
    'Deniz, eve dönünce ne yapacaklarının listesini çıkarmış. En üstte herkesin ortak maddesi: "Sıcak su ile duş."',
    'Deniz has made a list of what everyone will do when they get home. At the top, everyone\'s shared item: "A hot shower."'],
    ['Listeye sen de yaz', 'Add your own line', { m: 6, t: { deniz: 3 } }],
    ['"Henüz erken" de', '"It\'s too early for that"', { m: -3 }]),
  K('dd_113', 'levan', D(113), [
    'Levan martısı "Kaptan" bu sabah gelmedi. Levan bütün gün küpeştede bekledi. Kimse bir şey söyleyemiyor.',
    'Levan\'s gull "Captain" didn\'t come this morning. Levan waited at the rail all day. Nobody knows what to say.'],
    ['Yanında bekle', 'Wait with him', { t: { levan: 6 }, mo: { levan: 2 } }],
    ['"Göç etmiştir, iyi bir işaret"', '"It\'s migrating, a good sign"', { mo: { levan: 4 }, m: 2 }]),
  K('dd_116', 'yasar', D(116), [
    'Yaşar son çay paketini açtı. "Bunu sona saklamıştım kaptan. Son dört gün, her sabah bir bardak, herkese."',
    'Yaşar has opened the last packet of tea. "I saved this for the end, captain. The last four days, a glass each morning, for everyone."'],
    ['Teşekkür et, ilk bardağı ona ver', 'Thank him, give him the first glass', { m: 6, t: { yasar: 5 } }],
    ['Bugün hepsini demle', 'Brew it all today', { m: 8 }]),
  K('dd_118', 'deck', D(118), [
    'İki gün kaldı. Gece kimse uyumadı; herkes salonda, kimse konuşmuyor ama kimse kalkmıyor da.',
    'Two days left. Nobody slept last night; everyone is in the mess, nobody talks, but nobody leaves either.'],
    ['Herkese teşekkür et', 'Thank everyone', { t: { all: 5 }, m: 5 }],
    ['Sessizliği bozma', 'Don\'t break the silence', { m: 3 }])
];
