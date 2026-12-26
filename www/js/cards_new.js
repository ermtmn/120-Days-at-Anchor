// Nehir (1. zabit) ve Tarık'ın (gemici) kartları. Karakterler dizinin senaryosundan, olaylar oyunun kendi kurgusundan:
// Nehir sakin ve keskindir, soru sorar ve cevabı bekler; kızı Ada'yı özler. Tarık çok konuşur, en olmadık anda şaka yapar; nişanlısı Zeynep'le düğününe yetişmek ister.
import { K } from './cards_s1.js';
const S1 = { minDay: 2, maxDay: 30 }, S2 = { minDay: 31, maxDay: 80 }, S3 = { minDay: 81, maxDay: 199 };
export const CARDS_NEW = [
  // ---------- düzen kurma ----------
  K('e1_question', 'nehir', S1, [
    'Nehir kapıyı çalıp içeri girdi: "Adamlar bana soruyor, ben de size. Armatörle en son ne zaman konuştunuz kaptan?"',
    'Nehir knocks and steps in: "The crew ask me, so I ask you. When did you last speak to the owner, captain?"'],
    ['"Telefonu açmıyor. Doğrusu bu."', '"He won\'t pick up. That\'s the truth."', { t: { nehir: 6, hamdi: 2 }, m: -2 }],
    ['"Bu seni ilgilendirmez"', '"That is not your concern"', { t: { nehir: -5 }, m: 1 }]),
  K('e1_bay', 'nehir', { ...S1, minDay: 4 }, [
    'Nehir haritayı masaya serdi: "İki mil içeride çamurlu, korunaklı bir koy var. Kışın burada hiç siper yok. Yer değiştirmek için izin isteyelim mi?"',
    'Nehir spreads the chart on the table: "Two miles in there is a sheltered bay with a mud bottom. Out here there is no lee in winter. Shall we ask to shift anchorage?"'],
    ['Limandan izin iste', 'Ask the port for permission', { c: -3, h: 3, t: { nehir: 4 } }],
    ['Acente "yerinizden kıpırdamayın" dedi', 'The agent said "do not move"', { h: -2, t: { nehir: -3 } }]),
  K('e1_wedding', 'tarik', S1, [
    'Tarık elinde nişanlısının fotoğrafıyla geldi: "Kaptan, salonu tuttuk. Zeynep tarih soruyor. Ne diyeyim? Yakında desem yalan mı olur, şaka mı?"',
    'Tarık comes with his fiancée\'s photo: "Captain, we booked the hall. Zeynep wants a date. What do I say? If I say soon, is that a lie or a joke?"'],
    ['"Ver telefonu, ben konuşayım"', '"Give me the phone, I\'ll talk to her"', { t: { tarik: 6 }, mo: { tarik: 4 } }],
    ['"Tarih verme"', '"Don\'t give her a date"', { mo: { tarik: -4 }, t: { tarik: 1 } }]),
  K('e1_joke', 'hamdi', S1, [
    'Tarık güverteye "Satılık gemi, az kullanılmış, mürettebatı üstünde" yazan bir karton asmış. Yarısı güldü, Hamdi kartonu yırttı.',
    'Tarık has hung a cardboard sign on deck: "Ship for sale, lightly used, crew included." Half of them laughed; Hamdi tore it down.'],
    ['Gül, kartonu geri as', 'Laugh, hang it back up', { m: 4, t: { tarik: 3, hamdi: -4 }, r: { 'hamdi|tarik': -5 } }],
    ['Hamdi haklı', 'Hamdi is right', { t: { hamdi: 3, tarik: -3 }, mo: { tarik: -3 } }]),
  K('e1_marks', 'tarik', { ...S1, minDay: 6 }, [
    'Tarık kamarasında, rafın arkasında duvara kazınmış çizgiler buldu: beşer beşer, sıra sıra. "Biri burada gün saymış kaptan. Doksan bire kadar."',
    'Behind the shelf in his cabin Tarık has found lines scratched into the wall, in fives, row upon row. "Somebody counted days in here, captain. Up to ninety-one."'],
    ['Üstünü boyayın', 'Paint over it', { h: 1, m: -1 }],
    ['"Demek doksan bir gün dayanmışlar"', '"So they lasted ninety-one days"', { m: 3, t: { tarik: 3 } }]),
  K('e1_drill', 'nehir', { ...S1, minDay: 5 }, [
    'Nehir filika talimi yapmak istiyor. Hamdi homurdandı: "Demirdeyiz, nereye kaçacağız?" Nehir bekledi: "Yanarsak?"',
    'Nehir wants a lifeboat drill. Hamdi grumbles: "We are at anchor, where would we run?" Nehir waits a moment: "And if we burn?"'],
    ['Talimi yapın', 'Run the drill', { h: 2, m: -1, t: { nehir: 5, hamdi: -2 } }],
    ['Başka zaman', 'Some other time', { t: { nehir: -4, hamdi: 2 } }]),
  // ---------- kıtlık ----------
  K('e2_ada', 'nehir', S2, [
    'Bugün Nehir\'in kızı Ada sekiz yaşına giriyor. Uydu telefonunda son kontör var. Nehir istemedi, yalnız saate baktı.',
    'Today Nehir\'s daughter Ada turns eight. There is one last credit on the satellite phone. Nehir did not ask; she only looked at the clock.'],
    ['Telefonu ona ver', 'Hand her the phone', { c: -3, mo: { nehir: 9 }, t: { nehir: 6 } }],
    ['Kontör acil durum için', 'The credit is for emergencies', { mo: { nehir: -7 }, t: { nehir: -4 } }]),
  K('e2_bag', 'tarik', S2, [
    'Tarık çantasını toplamış: "Kâğıdı imzalarım, umurumda değil." İnerse birikmiş maaşı yanacak. Fermuar sıkışmış, çekip duruyor.',
    'Tarık has packed his bag: "I\'ll sign the paper, I don\'t care." If he leaves, his back pay is gone. The zip is stuck and he keeps pulling at it.'],
    ['Nehir\'i yanına gönder', 'Send Nehir to him', { t: { tarik: 4 }, mo: { tarik: 5 }, r: { 'nehir|tarik': 8 } }],
    ['"Giden gider"', '"Leave if you like"', { t: { tarik: -8 }, mo: { tarik: -4 } }]),
  K('e2_orders', 'nehir', S2, [
    'Nehir güvertenin raspa edilmesini istedi, Hamdi "Önce halatlar" dedi. İkisi de sana bakıyor. Güvertede herkes durdu.',
    'Nehir wants the deck chipped; Hamdi says "ropes first." Both are looking at you. Everyone on deck has stopped.'],
    ['Nehir\'in dediği olur', 'We do it Nehir\'s way', { h: 2, t: { nehir: 5, hamdi: -5 }, r: { 'hamdi|nehir': -6 } }],
    ['Güverte Hamdi\'nin işi', 'The deck is Hamdi\'s', { h: 2, t: { hamdi: 5, nehir: -4 }, r: { 'hamdi|nehir': -4 } }]),
  K('e2_glasses', 'tarik', S2, [
    'Tarık\'ın annesinin gözlüğü kırılmış. "Görüyorum diyor kaptan, ama çaya tuz atıyor." Gülmeye çalıştı, olmadı.',
    'Tarık\'s mother has broken her glasses. "She says she can see, captain, but she puts salt in the tea." He tried to laugh and could not.'],
    ['Kasadan biraz para gönder', 'Send some money from the safe', { c: -6, mo: { tarik: 7 }, t: { tarik: 6 } }],
    ['"Kasada bize yetecek kadar yok"', '"There isn\'t enough even for us"', { mo: { tarik: -5 } }]),
  K('e2_weddingday', 'yasar', { ...S2, minDay: 45 }, [
    'Bugün Tarık\'ın düğün günüydü. Salon boş kaldı. Yaşar sana fısıldadı: "Son unla bir pasta yapsam? Çocuk sabahtan beri tek şaka yapmadı."',
    'Today was to be Tarık\'s wedding day. The hall stands empty. Yaşar whispers: "What if I bake a cake with the last good flour? The boy hasn\'t made one joke since morning."'],
    ['Pastayı yap, masayı kur', 'Bake it, lay the table', { f: -3, m: 5, mo: { tarik: 8 }, r: { 'tarik|yasar': 6 } }],
    ['Üstüne gitmeyin', 'Leave him be', { mo: { tarik: -4 } }]),
  K('e2_radarwatch', 'nehir', { ...S2, minDay: 40 }, [
    'Nehir üç gecedir köprüüstünde uyuyor. "Uyumuyorum, dinleniyorum" diyor. Elleri titriyor.',
    'Nehir has slept on the bridge three nights running. "I am not sleeping, I am resting," she says. Her hands are shaking.'],
    ['Bu gece nöbeti sen tut', 'Take tonight\'s watch yourself', { hp: { nehir: 6 }, t: { nehir: 5 }, set: 'captainWatch' }],
    ['Köprüüstü ona emanet', 'The bridge is in her hands', { h: 2, hp: { nehir: -5 }, t: { nehir: 2 } }]),
  // ---------- kriz ----------
  K('e3_reasons', 'nehir', S3, [
    'Hava raporu kötü. Nehir haritayı katladı: "Bir gece bana hiç anlamı olmayan bir emir verirseniz sormaya vakit olmaz. O yüzden şimdi soruyorum: Neyden korkuyorsunuz?"',
    'The forecast is bad. Nehir folds the chart: "If one night you give me an order that makes no sense, there will be no time to ask. So I ask now. What are you afraid of?"'],
    ['Aklındakini anlat', 'Tell her what is on your mind', { t: { nehir: 8 }, m: 2, h: 2 }],
    ['"Emir verilince uyarsın"', '"You follow orders when they come"', { t: { nehir: -7 } }]),
  K('e3_somebody', 'tarik', S3, [
    'Tarık küpeştede: "Yirmi iki yaşındayım kaptan. Bu yaşta biri olurum sanıyordum." Bu sefer şaka yapmıyor.',
    'Tarık at the rail: "I am twenty-two, captain. I thought by now I\'d be somebody." For once he is not joking.'],
    ['Nehir sana seyir öğretsin', 'Let Nehir teach you navigation', { mo: { tarik: 8 }, t: { tarik: 6 }, r: { 'nehir|tarik': 6 } }],
    ['"Önce bu gemiden sağ in"', '"First get off this ship alive"', { mo: { tarik: 2 }, t: { tarik: 1 } }]),
  K('e3_log', 'nehir', S3, [
    'Nehir ilk günden beri ayrı bir defter tutmuş: yenen her öğün, sönen her ışık, tutulmayan her söz. "Bir gün soran olursa okusun. Ama içinde siz de varsınız."',
    'Nehir has kept a separate log since day one: every meal, every blackout, every broken promise. "If anyone ever asks, let them read it. But you are in it too."'],
    ['Olduğu gibi gönder', 'Send it as it is', { c: 6, t: { all: 2, nehir: 5 } }],
    ['Kendi sayfalarını çıkar', 'Take your own pages out', { c: 3, t: { nehir: -9, deniz: -3 } }]),
  // ---------- gündelik ----------
  K('ed_talk', 'levan', { minDay: 5, cd: 24 }, [
    'Tarık nöbette iki saat aralıksız konuşmuş. Levan geldi, tek cümle söyledi: "Kaptan. Beni başka nöbete ver."',
    'Tarık talked for two hours straight on watch. Levan came to you with a single sentence: "Captain. Put me on another watch."'],
    ['Nöbetleri ayır', 'Split their watches', { mo: { levan: 3, tarik: -2 } }],
    ['"Alışırsın"', '"You\'ll get used to it"', { r: { 'levan|tarik': 3 }, mo: { levan: -2 } }]),
  K('ed_dishes', 'yasar', { minDay: 4, cd: 26 }, [
    'Tarık bulaşıkta bir tabak daha kırdı. Yaşar sayıyor: "On iki tabaktan dokuzu kaldı evlat. Yakında elden yiyeceğiz."',
    'Tarık has broken another plate at the sink. Yaşar is counting: "Nine left out of twelve, son. Soon we\'ll be eating out of our hands."'],
    ['Teneke tabaklara geçin', 'Switch to tin plates', { m: -1, mo: { yasar: 2 } }],
    ['Kırılsın, canı sağ olsun', 'Let it break, he\'s in one piece', { m: 2, t: { tarik: 2 } }]),
  K('ed_ada_letter', 'nehir', { minDay: 12, cd: 40 }, [
    'Nehir\'in kızı Ada bir resim göndermiş: teleskopla denize bakan bir çocuk, ufukta küçücük bir gemi. Nehir resmi köprüüstüne astı.',
    'Nehir\'s daughter Ada has sent a drawing: a child looking out to sea through a telescope, a tiny ship on the horizon. Nehir has pinned it up on the bridge.'],
    ['Akşam herkese göster', 'Show everyone at supper', { m: 4, mo: { nehir: 3 } }],
    ['Bir şey söyleme, resme bak', 'Say nothing, look at the drawing', { t: { nehir: 4 } }]),
  // ---------- gece ----------
  K('en_radar', 'nehir', { night: true, minDay: 8, maxDay: 199 }, [
    'Nehir seni köprüüstüne çağırdı. Radarda, tam arkanızda küçük bir nokta var; saatlerdir yerinden oynamıyor. "O ne zamandır orada kaptan?"',
    'Nehir calls you to the bridge. On the radar, right astern, there is a small dot; it has not moved for hours. "How long has that been there, captain?"'],
    ['Projektörü yakın', 'Put the searchlight on it', { u: -2, m: 1, t: { nehir: 3 } }],
    ['İzlemeye devam et', 'Keep watching it', { m: -2, h: 1, t: { nehir: 2 } }]),
  K('en_zeynep', 'tarik', { night: true, minDay: 6, maxDay: 199 }, [
    'Tarık güvertede telefonu havaya kaldırmış, çekim arıyor. "Zeynep\'e iyi geceler diyecektim. Bir çizgi var kaptan, tek bir çizgi."',
    'Tarık is on deck holding his phone up, hunting for signal. "I was going to say good night to Zeynep. There\'s one bar, captain, just the one."'],
    ['Üst güverteye çıksın', 'Send him up to the top deck', { mo: { tarik: 5 }, t: { tarik: 3 } }],
    ['"Yat artık, sabah iş var"', '"Get to bed, there\'s work in the morning"', { hp: { tarik: 2 }, mo: { tarik: -3 } }]),
  K('en_story', 'deck', { night: true, minDay: 10, maxDay: 199 }, [
    'Salonda Tarık ile Rıza oturmuş. Rıza yirmi yıl önceki bir fırtınayı anlatıyor, Tarık ilk defa susuyor.',
    'In the mess Tarık sits with Rıza. Rıza is telling the story of a storm twenty years ago, and for the first time Tarık is quiet.'],
    ['Otur, dinle', 'Sit down and listen', { m: 3, r: { 'riza|tarik': 8 }, t: { riza: 2, tarik: 2 } }],
    ['Bölme, geç git', 'Don\'t interrupt, walk on', { r: { 'riza|tarik': 6 } }])
];
