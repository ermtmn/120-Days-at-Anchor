// Gündelik kartlar: oyun boyunca aralıklarla yeniden çıkabilir (cd: en az kaç gün sonra).
// Hava (wx), jeneratör (gen) ve kişilerin gündelik dertleri.
import { K } from './cards_s1.js';
const D = (minDay, cd = 20, extra = {}) => ({ minDay, cd, ...extra });

export const CARDS_DAILY = [
  // ---------- hava ----------
  K('g_rain_leak', 'hamdi', D(3, 18, { wx: 'rain' }), [
    'Yağmur köprüüstü tavanından içeri sızıyor; telsizin üstüne damlıyor.',
    'Rain is leaking through the bridge ceiling, dripping onto the radio.'],
    ['Hamdi tavanı yamasın', 'Have Hamdi patch the ceiling', { h: 3, hp: { hamdi: -2 } }],
    ['Telsizi naylonla ört', 'Cover the radio with plastic', { h: -2 }]),
  K('g_rain_shower', 'levan', D(3, 16, { wx: 'rain' }), [
    'Levan sabunu kapıp güverteye çıktı: "Yağmur duşu kaptan! Tatlı su bedava!"',
    'Levan grabs the soap and heads out on deck: "Rain shower, captain! Free fresh water!"'],
    ['Herkes yıkansın', 'Everyone washes', { m: 4, hp: { all: 2 } }],
    ['Önce varilleri doldurun', 'Fill the drums first', { w: 4, mo: { levan: -1 } }]),
  K('g_fog', 'deniz', D(3, 18, { wx: 'cloudy' }), [
    'Sis bastı. Limandan geçen gemiler sis düdüğü çalıyor; bizim düdük çalışmıyor.',
    'Fog has come down. Ships passing the harbour sound their horns; ours does not work.'],
    ['Zili elle çalın, nöbet tutun', 'Ring the bell by hand, keep watch', { hp: { deniz: -2, levan: -2 }, t: { deniz: 2 } }],
    ['Fenerleri yakın, yeter', 'Lights on, that\'s enough', { u: -2 }]),
  K('g_heat', 'yasar', D(3, 18, { wx: 'clear', maxDay: 75 }), [
    'Çok sıcak. Soğuk oda zorlanıyor, Yaşar taze yiyeceklerin bugün pişirilmesi gerektiğini söylüyor.',
    'It is very hot. The cold room is struggling; Yaşar says the fresh food must be cooked today.'],
    ['Bugün bol yiyelim', 'We eat well today', { f: -3, m: 5 }],
    ['Kurut, tuzla', 'Dry it and salt it', { f: -1, mo: { yasar: -2 } }]),
  K('g_wind', 'hamdi', D(5, 20), [
    'Rüzgâr sertleşti, zincir boşa alıyor. Hamdi kaloma (zincir boyu) arttırmak istiyor.',
    'The wind has freshened and the chain is snatching. Hamdi wants to pay out more chain.'],
    ['Zinciri kaçır', 'Pay out more chain', { h: 3, hp: { hamdi: -2, levan: -2 } }],
    ['Böyle kalsın', 'Leave it', { h: -3 }]),
  // ---------- jeneratör ----------
  K('g_gen_noise', 'riza', D(4, 18, { gen: 'on' }), [
    'Jeneratörden tıkırtı geliyor. Rıza bir gün kapatıp bakım yapmak istiyor; gece karanlık geçer.',
    'A knocking from the generator. Rıza wants to shut it down a day for maintenance; the night will be dark.'],
    ['Kapat, bakım yap', 'Shut it down, service it', { gen: 'off', u: 3, t: { riza: 3 } }],
    ['Çalışsın, risk alalım', 'Keep it running, take the risk', { chain: { id: 'c_gen_fail', in: 4 } }]),
  K('g_gen_fridge', 'yasar', D(4, 20, { gen: 'off' }), [
    'Jeneratör kapalı, soğuk odanın kapısından su sızıyor. Yaşar etleri bugün pişirmek zorunda.',
    'With the generator off, water is seeping from the cold-room door. Yaşar has to cook the meat today.'],
    ['Ziyafet: hepsini pişir', 'A feast: cook it all', { f: -2, m: 5 }],
    ['Tuzla, sakla', 'Salt it, keep it', { f: -4, mo: { yasar: 2 } }]),
  K('g_dark', 'deniz', D(4, 18, { gen: 'off' }), [
    'Karanlıkta Deniz merdivenden düştü; bileği burkuldu.',
    'Deniz fell down the ladder in the dark and sprained his wrist.'],
    ['Merdivenlere fener as', 'Hang lamps on the ladders', { u: -1, hp: { deniz: -3 }, t: { deniz: 2 } }],
    ['Dikkat etsin', 'He should be careful', { hp: { deniz: -6 }, t: { deniz: -3 } }]),
  // ---------- kişiler ----------
  K('g_riza_daughter', 'riza', D(6, 25), [
    'Rıza\'nın kızı aradı: okul harcını yatırmazsa kaydı silinecek. Rıza sessizce telefonu kapattı.',
    'Rıza\'s daughter called: if the school fee isn\'t paid her enrolment will be cancelled. Rıza hung up in silence.'],
    ['Ortak kasadan borç ver', 'Lend from the common fund', { c: -6, t: { riza: 8, hamdi: -3 } }],
    ['Sendikaya yazı yazalım', 'Let\'s write to the union', { t: { riza: 3 }, mo: { riza: -2 } }]),
  K('g_hamdi_order', 'hamdi', D(5, 18), [
    'Hamdi, Levan\'a üçüncü kez güverteyi yıkatıyor. Levan sana bakıyor.',
    'Hamdi is making Levan wash the deck for the third time. Levan looks at you.'],
    ['Hamdi\'yi durdur', 'Stop Hamdi', { t: { levan: 5, hamdi: -5 }, r: { 'hamdi|levan': -3 } }],
    ['Lostromonun işine karışma', 'Don\'t interfere with the bosun', { t: { hamdi: 3, levan: -4 }, r: { 'hamdi|levan': -4 } }]),
  K('g_yasar_joke', 'yasar', D(4, 16), [
    'Yaşar salonda armatörü taklit ediyor; herkes kahkahalarla gülüyor. Hamdi "ayıp" diyor.',
    'Yaşar does an impression of the owner in the mess; everyone is roaring with laughter. Hamdi says "that\'s not right".'],
    ['Sen de gül', 'Laugh along', { m: 5, t: { hamdi: -2 } }],
    ['Hamdi haklı, yeter', 'Hamdi is right, that\'s enough', { m: -2, t: { hamdi: 3, yasar: -3 } }]),
  K('g_levan_turkish', 'levan', D(8, 24), [
    'Levan ilk kez bütün bir cümleyi Türkçe kurdu: "Kaptan, bugün balık çok güzel olacak." Herkes alkışladı.',
    'For the first time Levan says a whole sentence in Turkish: "Captain, the fish will be very good today." Everyone claps.'],
    ['Ona Türkçe ders ver', 'Give him a Turkish lesson', { t: { levan: 5 }, mo: { levan: 5 } }],
    ['Gülümse, geç', 'Smile, move on', { mo: { levan: 2 } }]),
  K('g_deniz_followers', 'deniz', D(10, 22), [
    'Deniz\'in paylaşımları çok yayılmış; binlerce kişi takip ediyor. Hamdi "gemiyi sirke çevirdin" diyor.',
    'Deniz\'s posts have spread widely; thousands follow him. Hamdi says "you\'ve turned the ship into a circus".'],
    ['Deniz devam etsin', 'Let Deniz carry on', { set: 'media', mo: { deniz: 5 }, t: { hamdi: -3 }, r: { 'deniz|hamdi': -4 } }],
    ['Paylaşımları sen onayla', 'You approve every post', { t: { deniz: -2, hamdi: 3 } }]),
  K('g_sick_day', 'hamdi', D(6, 16), [
    'Hamdi sırtını incitmiş, kalkamıyor ama "işler aksamasın" diye yataktan emir veriyor.',
    'Hamdi has hurt his back and can\'t get up, but gives orders from his bunk "so the work doesn\'t slip".'],
    ['Zorla dinlendir', 'Make him rest', { hp: { hamdi: 6 }, mo: { hamdi: -2 } }],
    ['Emir vermeye devam etsin', 'Let him keep giving orders', { hp: { hamdi: -2 }, t: { hamdi: 2 }, m: -1 }]),
  K('g_quarrel_food', 'yasar', D(8, 15), [
    'Dün akşam yemekte Rıza, Levan\'ın tabağının daha dolu olduğunu söyledi. O zamandan beri konuşmuyorlar.',
    'At supper last night Rıza said Levan\'s plate was fuller. They have not spoken since.'],
    ['Tabakları herkesin önünde tart', 'Weigh the plates in front of everyone', { m: -1, t: { all: 2 }, r: { 'levan|riza': 2 } }],
    ['"Saçmalama Rıza"', '"Don\'t be ridiculous, Rıza"', { t: { riza: -4, levan: 2 }, r: { 'levan|riza': -5 } }]),
  K('g_photo', 'deniz', D(5, 30), [
    'Deniz herkesi güvertede topladı: "Bir hatıra fotoğrafı!" Hamdi gelmek istemiyor.',
    'Deniz gathers everyone on deck: "A souvenir photo!" Hamdi doesn\'t want to come.'],
    ['Hamdi\'yi ikna et', 'Persuade Hamdi', { m: 4, r: { 'deniz|hamdi': 5 }, t: { hamdi: -1 } }],
    ['Onsuz çekin', 'Take it without him', { m: 2, r: { 'deniz|hamdi': -3 } }]),
  K('g_hull_scrape', 'hamdi', D(10, 25), [
    'Su hattında midye ve yosun tutmuş. Hamdi iskele sallayıp kazımak istiyor; tehlikeli iş.',
    'Mussels and weed have grown at the waterline. Hamdi wants to rig a stage over the side and scrape; it\'s dangerous work.'],
    ['Kazıyın, midyeleri pişirin', 'Scrape it, cook the mussels', { h: 4, f: 3, fKind: 'fish', hp: { hamdi: -3, levan: -3 } }],
    ['Riskli, yapmayın', 'Too risky, don\'t', { h: -1 }]),
  K('g_book', 'yasar', D(6, 30), [
    'Yaşar\'ın kamarasında eski bir roman var. Akşamları yüksek sesle okumayı öneriyor.',
    'Yaşar has an old novel in his cabin. He suggests reading it aloud in the evenings.'],
    ['Her akşam bir bölüm', 'A chapter every evening', { m: 4, r: { 'deniz|yasar': 3, 'levan|yasar': 2 } }],
    ['İsteyen okusun', 'Whoever wants to, reads', { m: 1 }]),
  K('g_bet', 'hamdi', D(10, 25), [
    'Hamdi iddiaya giriyor: "Acente bu hafta da yalan söyleyecek. Kaybeden bir hafta bulaşık yıkar." Deniz kabul etti.',
    'Hamdi bets: "The agent will lie again this week. Loser washes dishes for a week." Deniz takes the bet.'],
    ['Sen de katıl', 'Join the bet', { m: 3, r: { 'deniz|hamdi': 4 } }],
    ['Böyle şeylerle eğlenmeyin', 'Don\'t make fun of it', { m: -2, t: { hamdi: -2 } }]),
  K('g_seagull', 'levan', D(4, 20), [
    'Bir martı Levan\'ın kovasından balığı kaptı. Levan küfrederek peşinden koştu, herkes güldü.',
    'A gull snatches a fish from Levan\'s bucket. Levan chases it, swearing; everyone laughs.'],
    ['Kovaya kapak yapın', 'Make a lid for the bucket', { f: 1, fKind: 'fish', m: 2 }],
    ['Gülün, geçin', 'Laugh and move on', { m: 4, f: -1 }]),
  K('g_engine_teach', 'riza', D(8, 26), [
    'Rıza, Deniz\'e jeneratörü öğretmek istiyor: "Ben hastalanırsam biri bilmeli."',
    'Rıza wants to teach Deniz the generator: "If I fall ill, someone must know it."'],
    ['İyi fikir, öğretsin', 'Good idea, let him teach', { r: { 'deniz|riza': 6 }, mo: { riza: 3, deniz: 3 } }],
    ['Deniz\'in köprüüstünde işi var', 'Deniz has work on the bridge', { mo: { riza: -2 } }]),
  K('g_water_ration', 'yasar', D(15, 18, { maxW: 50 }), [
    'Tatlı su azalıyor. Yaşar bulaşığı deniz suyuyla yıkamayı, yemekte tatlı su kullanmayı öneriyor.',
    'Fresh water is running low. Yaşar suggests washing dishes in seawater and keeping fresh water for cooking.'],
    ['Uygula', 'Do it', { w: 4, m: -1 }],
    ['Hijyen önemli', 'Hygiene matters', { w: -2, hp: { all: 2 } }]),
  K('g_capt_tired', 'captain', D(12, 22), [
    'Aynada kendine baktın: göz altların mosmor. Kimse fark etmedi sanıyorsun ama Yaşar bir bardak çay bıraktı.',
    'You look in the mirror: dark rings under your eyes. You think nobody has noticed, but Yaşar left you a cup of tea.'],
    ['Bir gün kendine izin ver', 'Give yourself a day off', { t: { hamdi: -2 }, m: 2 }],
    ['Devam, kaptan dinlenmez', 'Carry on, captains don\'t rest', { t: { hamdi: 2 }, m: -1 }]),
  K('g_hope', 'radio', D(10, 21), [
    'Telsizde bir yabancı gemi: "Sizi haberlerde gördük. Size erzak bırakabiliriz, rotamız üstünde."',
    'A foreign ship on the radio: "We saw you on the news. We can drop off supplies; you\'re on our route."'],
    ['Minnetle kabul et', 'Accept gratefully', { f: 6, fKind: 'cans', w: 4, m: 5 }],
    ['Liman izin vermez, teşekkür et', 'The port won\'t allow it, thank them', { m: 2 }]),
  K('g_insult', 'deniz', D(8, 18), [
    'Hamdi, Deniz\'e herkesin önünde "okul çocuğu" dedi. Deniz yumruklarını sıktı.',
    'Hamdi calls Deniz a "schoolboy" in front of everyone. Deniz clenches his fists.'],
    ['Hamdi özür dilesin', 'Hamdi apologises', { t: { hamdi: -4, deniz: 5 }, r: { 'deniz|hamdi': 3 } }],
    ['İkisini ayır, sonra konuş', 'Separate them, talk later', { r: { 'deniz|hamdi': -3 } }]),
  K('g_clean_day', 'hamdi', D(5, 14), [
    'Gemi pis kokmaya başladı. Hamdi genel temizlik günü ilan etmek istiyor; herkes söyleniyor.',
    'The ship has started to stink. Hamdi wants to declare a general clean-up day; everyone grumbles.'],
    ['Temizlik günü', 'Clean-up day', { hp: { all: 2 }, m: -1, t: { hamdi: 3 }, job: 'clean' }],
    ['Yarın', 'Tomorrow', { hp: { all: -1 } }]),
  K('g_fish_glut', 'levan', D(5, 18), [
    'İstavrit sürüsü geminin altına girdi! Levan herkesin olta atmasını istiyor.',
    'A shoal of horse mackerel is under the ship! Levan wants everyone to fish.'],
    ['Herkes oltaya', 'Everyone fishes', { f: 7, fKind: 'fish', m: 4 }],
    ['Levan tutsun, yeter', 'Levan can do it', { f: 3, fKind: 'fish' }]),
  K('g_tension_watch', 'levan', D(12, 18), [
    'Levan nöbette uyuyakaldı. Hamdi onu tekmeleyerek uyandırmış; Levan\'ın dudağı kanıyor.',
    'Levan fell asleep on watch. Hamdi woke him with a kick; Levan\'s lip is bleeding.'],
    ['Hamdi\'yi uyar', 'Reprimand Hamdi', { t: { levan: 5, hamdi: -6 }, r: { 'hamdi|levan': -4 } }],
    ['Nöbette uyumak ağır suç', 'Sleeping on watch is serious', { t: { levan: -6, hamdi: 3 }, r: { 'hamdi|levan': -6 } }]),
  K('g_agent_food', 'agent', D(9, 20), [
    'Acente bir koli erzak gönderdi: makarna, konserve, çay. "Armatörün hesabına" diyor.',
    'The agent sends a box of supplies: pasta, tins, tea. "On the owner\'s account," he says.'],
    ['Teşekkür et, al', 'Thank him, take it', { f: 7, fKind: 'pasta', m: 2 }],
    ['Al ama makbuz iste', 'Take it, ask for a receipt', { f: 7, fKind: 'pasta', set: 'paperTrail' }]),
  K('g_music_night', 'deniz', D(6, 20), [
    'Deniz telefonundan eski bir şarkı açtı; Yaşar ağladı, Rıza mırıldandı.',
    'Deniz plays an old song on his phone; Yaşar weeps, Rıza hums along.'],
    ['Biraz daha çalsın', 'Let it play a little longer', { u: -1, m: 5 }],
    ['Şarj bitmesin', 'Save the battery', { m: 1 }]),
  K('g_waste_oil', 'riza', D(10, 25, { gen: 'on' }), [
    'Rıza atık yağı süzüp jeneratöre katmayı deniyor. İşe yarayabilir, motoru da bozabilir.',
    'Rıza is trying to filter waste oil into the generator fuel. It might work; it might also wreck the engine.'],
    ['Dene', 'Try it', { u: 5, chain: { id: 'c_gen_fail', in: 6 } }],
    ['Risk alma', 'Don\'t risk it', { t: { riza: -1 } }]),
  K('g_dream_talk', 'yasar', D(8, 22), [
    'Salonda herkes eve dönünce ilk ne yapacağını anlatıyor. Sıra sana geldi.',
    'In the mess everyone says what they\'ll do first when they get home. Your turn.'],
    ['"Bu masadakileri soframa çağıracağım"', '"Have everyone at this table round for dinner"', { m: 5, t: { all: 3 } }],
    ['"Bir daha denize çıkmayacağım"', '"Never go to sea again"', { m: -2, t: { all: 1 } }]),
  K('g_hamdi_respect', 'hamdi', D(15, 28), [
    'Hamdi senin bir kararını mürettebata savundu: "Kaptan doğru yaptı." Sonra sana göz kırptı.',
    'Hamdi defended one of your decisions to the crew: "The captain did right." Then he winked at you.'],
    ['Akşam ona teşekkür et', 'Thank him in the evening', { t: { hamdi: 6 } }],
    ['Bir şey deme', 'Say nothing', { t: { hamdi: 2 } }]),
  K('g_sea_burial', 'deck', D(20, 40), [
    'Güverteye ölü bir martı düşmüş. Levan bunu kötüye yoruyor.',
    'A dead gull has dropped onto the deck. Levan takes it as a bad omen.'],
    ['Denize bırakın, dua edin', 'Give it to the sea, say a few words', { m: 2, mo: { levan: 3 } }],
    ['Batıl inanç, çöpe at', 'Superstition, bin it', { mo: { levan: -4 } }]),
  K('g_ship_creak', 'riza', D(15, 25), [
    'Gece boyunca gövdede bir çatırtı vardı. Rıza ambarda bir postanın çatladığını buldu.',
    'There was creaking in the hull all night. Rıza has found a cracked frame in the hold.'],
    ['Kaynakla, son elektrotları kullan', 'Weld it, use the last electrodes', { h: 6, u: -2, hp: { riza: -2 } }],
    ['Kayıt düş, izle', 'Log it, keep an eye on it', { h: -4 }]),
  K('g_cards_night', 'yasar', D(6, 18), [
    'Yaşar akşam herkesi okeye çağırıyor; dördüncü kişi yok. Seni bekliyorlar.',
    'Yaşar is calling everyone to play okey tonight; they\'re one short. They\'re waiting for you.'],
    ['Otur, oyna', 'Sit down, play', { m: 4, t: { yasar: 3, riza: 2 } }],
    ['Jurnalim var', 'I have the log to write', { m: -1 }]),
  K('g_parcel', 'radio', D(25, 30), [
    'Liman başkanlığından haber: aileler bir koli göndermiş. İçinde mektuplar, ilaç, kuruyemiş.',
    'News from the harbour master: the families have sent a parcel. Letters, medicine, nuts.'],
    ['Mektupları akşam yemeğinde dağıt', 'Hand out the letters at supper', { m: 8, hp: { all: 2 }, f: 2, fKind: 'sugar' }],
    ['Herkes kendi mektubunu alsın', 'Everyone collects their own', { m: 5, f: 2, fKind: 'sugar' }]),
  // ---------- gündelik gece ----------
  K('gn_rain_night', 'deck', D(3, 14, { night: true, wx: 'rain' }), [
    'Gece sağanak bastırdı. Ambar kapaklarındaki variller taşıyor; biri kalkıp yenisini koymalı.',
    'A downpour in the night. The drums on the hatch covers are overflowing; someone must get up and swap them.'],
    ['Kendin kalk', 'Get up yourself', { w: 5, t: { all: 2 } }],
    ['Nöbetçi halletsin', 'The watch can do it', { w: 4, hp: { levan: -1 } }]),
  K('gn_noise', 'deck', D(5, 16, { night: true }), [
    'Gece ambardan metal sesi geliyor. Nöbetçi aşağı inmeye korkuyor.',
    'A metallic noise from the hold in the night. The watchman is afraid to go down.'],
    ['Birlikte inin', 'Go down together', { t: { deniz: 3 }, m: 1 }],
    ['Sabahı bekleyin', 'Wait for morning', { m: -2 }]),
  K('gn_talk_late', 'deck', D(6, 15, { night: true }), [
    'Gece yarısı Rıza ile Hamdi salonda alçak sesle konuşuyor. Seni görünce sustular.',
    'Past midnight Rıza and Hamdi are talking quietly in the mess. They fall silent when they see you.'],
    ['Otur, çay iste', 'Sit down, ask for tea', { t: { riza: 2, hamdi: 2 } }],
    ['"İyi geceler" de, geç', 'Say "good night", move on', { t: { riza: -1, hamdi: -1 }, r: { 'hamdi|riza': 2 } }]),
  K('gn_insomnia', 'captain', D(8, 14, { night: true }), [
    'Uyuyamıyorsun. Jurnali açıp bugünü yazmaya çalışıyorsun ama kelimeler gelmiyor.',
    'You can\'t sleep. You open the log to write about today, but the words won\'t come.'],
    ['Güverteye çık, hava al', 'Go up on deck for air', { m: 1 }],
    ['Zorla yaz', 'Force yourself to write', { t: { all: 1 } }]),
  K('gn_ship_lights', 'deck', D(4, 18, { night: true }), [
    'Gece demir yerine bir yolcu gemisi geldi; ışıl ışıl. Güvertede müzik çalıyor. Mürettebat küpeştede izliyor.',
    'A cruise ship anchors nearby in the night, lit up from end to end. Music plays on its decks. The crew watch from the rail.'],
    ['Onlarla birlikte izle', 'Watch with them', { m: 2, mo: { deniz: 2 } }],
    ['"Herkes kamarasına"', '"Everyone to their cabins"', { m: -3, t: { hamdi: 2 } }]),
  K('gn_cat_night', 'deck', D(6, 20, { night: true, need: 'cat' }), [
    'Kedi gece kilerin kapısını tırmalıyor, aç. Levan kendi payından bir parça balık verdi.',
    'The cat is scratching at the pantry door in the night, hungry. Levan gave it a bit of fish from his own share.'],
    ['Kedinin payı olsun', 'Give the cat its own ration', { f: -1, mo: { levan: 3 }, m: 2 }],
    ['Fare tutsun, beslenmesin', 'Let it catch rats, no feeding', { mo: { levan: -2 } }])
];
