// 2. evre (31–80. gün): kıtlık ve gruplaşma. Çay ve sigara biter, açlık sinirleri bozar, gruplar oluşur.
import { K } from './cards_s1.js';
const S2 = { minDay: 31, maxDay: 80 };

export const CARDS_S2 = [
  K('s2_tea', 'yasar', { ...S2, maxTea: 1.2 }, [
    'Yaşar son çay paketini gösteriyor: "Demliği ikinci kez kullanırım, rengi açık olur ama çay çaydır."',
    'Yaşar shows you the last packet of tea: "I\'ll brew the leaves twice. It\'ll be pale, but tea is tea."'],
    ['Herkese açık çay', 'Pale tea for everyone', { m: 2, mo: { yasar: 2 } }],
    ['Çayı yalnız sabahları dağıt', 'Serve tea only in the mornings', { m: -2, t: { hamdi: 2 } }]),
  K('s2_cigs', 'riza', S2, [
    'Sigara bitti. Rıza titriyor, Hamdi herkese bağırıyor. Deniz\'in çantasında bir paket olduğu ortaya çıktı.',
    'The cigarettes are gone. Rıza is shaking, Hamdi is shouting at everyone. Deniz turns out to have a pack in his bag.'],
    ['Paketi paylaştır', 'Have the pack shared out', { mo: { riza: 5, hamdi: 5, deniz: -5 }, t: { deniz: -4 }, r: { 'deniz|riza': 4 } }],
    ['Deniz\'in malı, karışma', 'It\'s Deniz\'s, stay out of it', { mo: { riza: -4, hamdi: -4 }, r: { 'deniz|hamdi': -6, 'deniz|riza': -4 } }]),
  K('s2_stash', 'hamdi', S2, [
    'Hamdi kuzinenin dolabında saklı bir torba buldu: un, şeker, iki konserve. "Yaşar\'ın zulası bu!" diye bağırıyor.',
    'Hamdi has found a hidden bag in a galley cupboard: flour, sugar, two tins. "This is Yaşar\'s stash!" he shouts.'],
    ['Herkesin önünde Yaşar\'ı sorgula', 'Question Yaşar in front of everyone', { f: 3, fKind: 'flour', t: { yasar: -8, hamdi: 4 }, r: { 'hamdi|yasar': -8 } }],
    ['"Kötü günler için ayırmış" de', '"He set it aside for bad days"', { f: 3, fKind: 'flour', t: { yasar: 6, hamdi: -6 }, r: { 'hamdi|yasar': -4 } }]),
  K('s2_tooth', 'riza', S2, [
    'Rıza\'nın dişi apse yapmış, yüzü şişmiş. Diş hekimi karada; botla gitmesi için izin lazım.',
    'Rıza has an abscessed tooth and his face is swollen. The dentist is ashore; he needs permission to go by launch.'],
    ['Liman başkanlığından izin iste', 'Ask the harbour master for permission', { c: -5, hp: { riza: 15 }, t: { riza: 6 } }],
    ['Ağrı kesiciyle idare etsin', 'Let him manage with painkillers', { hp: { riza: -8 }, mo: { riza: -5 } }]),
  K('s2_swim', 'deniz', S2, [
    'Deniz: "Kıyı iki kilometre. Yüzerim kaptan; karaya çıkıp liman başkanıyla, gazetecilerle konuşurum." Ciddi görünüyor.',
    'Deniz: "The shore is two kilometres. I can swim it, captain; go ashore, talk to the harbour master and the journalists." He looks serious.'],
    ['Kesinlikle yasakla', 'Forbid it outright', { t: { deniz: -5 }, mo: { deniz: -4 } }],
    ['Onunla oturup konuş, vazgeçir', 'Sit down with him, talk him out of it', { t: { deniz: 5 }, mo: { deniz: 2 } }]),
  K('s2_gamble', 'yasar', S2, [
    'Akşamları salonda kâğıt oyunu ekmek payı üzerine oynanıyormuş. Levan iki günlük payını kaybetmiş.',
    'In the mess at night they have been playing cards for bread rations. Levan has lost two days\' share.'],
    ['Kumarı yasakla, payı geri ver', 'Ban gambling, give his share back', { t: { levan: 5, hamdi: -4 }, m: -2 }],
    ['Borç borçtur', 'A debt is a debt', { hp: { levan: -6 }, t: { levan: -6 }, r: { 'hamdi|levan': -6 } }]),
  K('s2_mold', 'yasar', S2, [
    'Kilerde küf: bir çuval pirinç yeşermiş. Yaşar ayıklayıp yıkayıp pişirebileceğini söylüyor.',
    'Mould in the pantry: a sack of rice has gone green. Yaşar says he can pick it over, wash and cook it.'],
    ['Çöpe at, risk alma', 'Throw it away, don\'t risk it', { f: -5 }],
    ['Ayıklayıp pişir', 'Pick it over and cook it', { hp: { all: -3 }, m: -1 }]),
  K('s2_letter_home', 'levan', S2, [
    'Levan annesine mektup yazmak istiyor ama Türkçe yazamıyor, Gürcüce yazsa acente okuyamaz. Senden yardım istiyor.',
    'Levan wants to write to his mother but can\'t write Turkish, and the agent can\'t read Georgian. He asks you for help.'],
    ['Birlikte yazın', 'Write it together', { t: { levan: 7 }, mo: { levan: 5 } }],
    ['Deniz yardım etsin', 'Let Deniz help', { mo: { levan: 3 }, r: { 'deniz|levan': 6 } }]),
  K('s2_ngo', 'radio', S2, [
    'Denizcilere yardım eden bir dernek telsizle arıyor: erzak gönderebilirler ama gemiyi fotoğraflayıp kampanya yapacaklar.',
    'A seafarers\' charity calls on the radio: they can send supplies, but they will photograph the ship for a campaign.'],
    ['Kabul et', 'Accept', { f: 10, fKind: 'pasta', w: 6, set: 'media', t: { hamdi: -3 } }],
    ['Gururumuz var', 'We have our pride', { t: { hamdi: 4 }, m: -3 }]),
  K('s2_weak', 'yasar', S2, [
    'Yaşar mutfakta bayıldı. Kalkınca "bir şey yok" dedi ama elleri titriyor. Son haftalarda payını başkalarına veriyormuş.',
    'Yaşar fainted in the galley. He got up saying "it\'s nothing" but his hands shake. He has been giving his share to others.'],
    ['Zorla tam pay yedir', 'Make him eat a full share', { f: -2, hp: { yasar: 8 }, t: { yasar: 3 } }],
    ['Bir gün dinlensin', 'Let him rest a day', { hp: { yasar: 4 }, m: -2 }]),
  K('s2_copper', 'hamdi', S2, [
    'Hamdi fısıldıyor: "Ambardaki yedek kabloları balıkçılar alır, bakırı iyi para eder. Kimse anlamaz."',
    'Hamdi whispers: "The fishermen will buy the spare cables in the hold; the copper fetches good money. Nobody will know."'],
    ['Sat', 'Sell', { c: 10, f: 4, set: 'smuggled', t: { hamdi: 5, riza: -4 } }],
    ['Geminin malı, dokunma', 'It belongs to the ship, leave it', { t: { hamdi: -4, riza: 3 } }]),
  K('s2_quiet', 'deniz', S2, [
    'Salonda iki grup oluşmuş: bir masada Hamdi, Rıza; ötekinde Yaşar, Levan, Deniz. Yemeklerde kimse konuşmuyor.',
    'Two groups have formed in the mess: Hamdi and Rıza at one table; Yaşar, Levan and Deniz at the other. Nobody talks at meals.'],
    ['Masaları birleştir, herkes bir arada', 'Push the tables together, everyone eats as one', { m: -1, r: { 'hamdi|levan': 5, 'deniz|hamdi': 5, 'riza|yasar': 3 } }],
    ['Zorlama, zamanla geçer', 'Don\'t force it, it will pass', { r: { 'hamdi|levan': -2, 'deniz|hamdi': -2 } }]),
  K('s2_fever2', 'levan', S2, [
    'Levan ateşler içinde yatıyor. Deniz internette araştırmış: "Belki tifo, belki grip. Bilmiyoruz."',
    'Levan is burning with fever. Deniz looked it up online: "Maybe typhoid, maybe flu. We don\'t know."'],
    ['Tahliye talep et', 'Request a medical evacuation', { leave: ['levan'], t: { all: 4 }, m: -4 }],
    ['Gemide bakarız', 'We\'ll nurse him aboard', { hp: { levan: -10, yasar: -2 }, t: { levan: 4 } }]),
  K('s2_hunger_strike', 'deniz', S2, [
    'Deniz: "Açlık grevi ilan edelim. Basın gelir, armatör utanır." Hamdi gülüyor: "Zaten açız."',
    'Deniz: "Let\'s declare a hunger strike. The press will come, the owner will be shamed." Hamdi laughs: "We\'re already starving."'],
    ['Sembolik grev: bir gün', 'A symbolic strike: one day', { f: 4, hp: { all: -4 }, set: 'media', m: 3, mo: { deniz: 6 } }],
    ['Hayır, sağlığımız lazım', 'No, we need our health', { mo: { deniz: -4 }, t: { hamdi: 2 } }]),
  K('s2_heater', 'riza', S2, [
    'Rıza: "Su yapıcıyı sökersem içinden çıkan bir parça jeneratörü kurtarır. Ama su yapıcı bir daha çalışmaz."',
    'Rıza: "If I strip the watermaker, one part will save the generator. But the watermaker will never run again."'],
    ['Sök', 'Strip it', { u: 6, w: -4, set: 'noWatermaker' }],
    ['İkisi de kalsın, şansımızı deneyelim', 'Keep both, take our chances', { chain: { id: 'c_gen_fail', in: 5 } }]),
  K('s2_singing', 'yasar', S2, [
    'Yaşar salonda bir türkü tutturdu, Levan Gürcüce bir şarkıyla cevap verdi. Hamdi masaya vurarak tempo tutuyor.',
    'Yaşar strikes up a folk song in the mess; Levan answers with a Georgian one. Hamdi beats time on the table.'],
    ['Sen de katıl', 'Join in', { m: 7, t: { all: 2 }, r: { 'hamdi|levan': 4, 'levan|yasar': 3 } }],
    ['Dinle, karışma', 'Listen, don\'t join', { m: 4 }]),
  K('s2_owner_call', 'agent', S2, [
    'Armatör ilk kez seni bizzat aradı: "Kaptan, mürettebatı sakin tut, sana ayrıca ikramiye var." Kimse duymadı.',
    'The owner calls you personally for the first time: "Captain, keep the crew calm and there\'s a bonus for you." Nobody heard.'],
    ['Herkese anlat', 'Tell everyone', { t: { all: 6 }, set: 'refusedBribe' }],
    ['Sessiz kal', 'Keep quiet', { c: 8, set: 'bribe', chain: { id: 's2c_bribe', in: 6 } }]),
  K('s2c_bribe', 'hamdi', { chainOnly: true }, [
    'Hamdi elinde bir banka dekontu ile geldi: "Armatör sana para göndermiş kaptan. Biz aç yatarken."',
    'Hamdi comes with a bank slip: "The owner sent you money, captain. While we went to bed hungry."'],
    ['Parayı ortak kasaya koy', 'Put the money in the common fund', { c: -8, f: 6, t: { all: -3 } }],
    ['"O benim meselem"', '"That\'s my business"', { t: { all: -10 }, r: { 'hamdi|riza': 4 } }]),
  K('s2_birthday', 'deniz', S2, [
    'Bugün Deniz\'in doğum günü. 24 yaşına girdi; hiç bu kadar uzak bir yerde kutlamamış.',
    'Today is Deniz\'s birthday. He turns 24; he has never celebrated so far from home.'],
    ['Yaşar bir kek yapsın', 'Have Yaşar bake a cake', { f: -2, fKind: 'flour', mo: { deniz: 8 }, m: 3, r: { 'deniz|hamdi': 4 } }],
    ['Bir kucaklama yeter', 'A hug will do', { mo: { deniz: 3 } }]),
  K('s2_lie_agent', 'agent', S2, [
    'Acente: "Maaşlar bu ay kesin." Geçen ay da aynısını söylemişti. Mürettebat telsizin başında bekliyor.',
    'Agent: "Wages this month, for sure." He said the same last month. The crew are waiting around the radio.'],
    ['"Acente yalan söylüyor" de', '"The agent is lying"', { t: { all: 4 }, m: -5 }],
    ['"Bekleyelim, görürüz"', '"We\'ll wait and see"', { m: 2, chain: { id: 'c_salary_lie', in: 7 } }]),
  K('s2_desert', 'riza', S2, [
    'Rıza: "Kaptan, ben bırakmak istiyorum. Kızımın okulu var, para lazım. Karada iş bulurum."',
    'Rıza: "Captain, I want to quit. My daughter has school, we need money. I\'ll find work ashore."'],
    ['Kalması için yalvar', 'Beg him to stay', { t: { riza: 5 }, mo: { riza: -3 } }],
    ['Saygı duy, gitsin', 'Respect it, let him go', { leave: ['riza'], m: -6, t: { all: 3 } }]),
  K('s2_trade_fuel', 'riza', S2, [
    'Yanaşan bir römorkör kaptanı, yarım varil mazot karşılığı geminin yedek pompasını istiyor.',
    'A tug captain alongside wants the ship\'s spare pump for half a drum of diesel.'],
    ['Değiş', 'Trade', { u: 8, set: 'smuggled' }],
    ['Pompa bize lazım', 'We need that pump', { t: { riza: 2 } }]),
  K('s2_pray', 'yasar', S2, [
    'Yaşar her akşam güvertede yalnız oturup denize bakıyor. "Annem derdi ki sabır acıdır, meyvesi tatlı."',
    'Every evening Yaşar sits alone on deck looking at the sea. "My mother used to say patience is bitter, its fruit is sweet."'],
    ['Yanına otur', 'Sit with him', { t: { yasar: 5 }, mo: { yasar: 4 } }],
    ['Onu yalnız bırak', 'Leave him alone', {}]),
  K('s2_rats2', 'yasar', S2, [
    'Fareler un çuvalını delmiş. Kedi yoksa her gece biraz daha kaybedeceğiz.',
    'Rats have got into the flour sack. Without a cat we will lose a little more every night.'],
    ['Tuzak kur, gece nöbeti', 'Set traps, a night watch', { f: -2, hp: { levan: -2 } }],
    ['Unu kaynatıp bisküvi yap', 'Bake the flour into biscuits now', { f: -1, m: 2, mo: { yasar: 3 } }]),
  K('s2_pact', 'hamdi', { minDay: 40, maxDay: 80 }, [
    'Hamdi, Rıza ile birlikte geldi: "Akşam payını biz dağıtalım. Sen bürokrasiyle uğraş." Bu bir teklif değil, bir talep.',
    'Hamdi comes with Rıza: "Let us hand out the evening rations. You deal with the paperwork." It is not an offer; it is a demand.'],
    ['Reddet: kaptan benim', 'Refuse: I am the captain', { t: { hamdi: -7, riza: -4 }, r: { 'hamdi|riza': 4 } }],
    ['Kabul et, yükü paylaş', 'Accept, share the load', { t: { hamdi: 6, riza: 3, yasar: -4, deniz: -4 }, set: 'hamdiRations' }]),
  K('s2_waterleak', 'riza', S2, [
    'Tatlı su tankının vanası sızdırıyor; gece boyunca damla damla akmış.',
    'The fresh-water tank valve is leaking; it has been dripping all night.'],
    ['Rıza hemen değiştirsin', 'Have Rıza replace it now', { w: -3, hp: { riza: -2 } }],
    ['Bir kova koy, sonra bakarız', 'Put a bucket under it, later', { w: -7 }]),

  // ---------- 2. evre gece ----------
  K('s2n_theft', 'deck', { night: true, ...S2 }, [
    'Gece kilerden ses geldi. Fener tuttuğunda Levan elinde bir konserveyle donup kaldı.',
    'A sound from the pantry at night. When you raise the torch, Levan freezes with a tin in his hand.'],
    ['Sessizce geri koymasını iste', 'Quietly have him put it back', { t: { levan: 5 }, set: 'secretLevan' }],
    ['Sabah herkese söyle', 'Tell everyone in the morning', { t: { levan: -8, hamdi: 4 }, r: { 'hamdi|levan': -5, 'levan|yasar': -4 } }]),
  K('s2n_shout', 'deck', { night: true, ...S2 }, [
    'Rıza gece içip güvertede bağırıyor: "Bu gemi bizi öldürecek!" Herkes uyandı.',
    'Rıza has been drinking and is shouting on deck: "This ship will kill us!" Everyone is awake.'],
    ['Şişeyi al, denize at', 'Take the bottle, throw it overboard', { t: { riza: -5 }, mo: { riza: -4 }, m: 2 }],
    ['Yanına otur, sakinleştir', 'Sit with him, calm him down', { t: { riza: 4 }, m: -2 }]),
  K('s2n_storm', 'deck', { night: true, ...S2 }, [
    'Gece fırtınası: dalgalar güverteye vuruyor, ambar kapağının brandası koptu.',
    'A storm in the night: waves sweep the deck and the hatch tarpaulin tears loose.'],
    ['Herkes güverteye, brandayı bağla', 'All hands on deck, lash the tarp', { h: 4, hp: { all: -4 }, r: { 'hamdi|levan': 3, 'deniz|hamdi': 3 } }],
    ['İçeride kalın, sabaha bakarız', 'Stay inside, see to it in the morning', { h: -6 }]),
  K('s2n_whisper2', 'deck', { night: true, ...S2 }, [
    'Gece koridorda Yaşar ile Deniz\'in sesi: "Kaptan bizi kandırıyor mu sence?"',
    'Voices in the corridor at night, Yaşar and Deniz: "Do you think the captain is lying to us?"'],
    ['Kapıyı aç, konuş', 'Open the door, talk to them', { t: { yasar: 4, deniz: 4 } }],
    ['Duymamış gibi yap', 'Pretend you didn\'t hear', { t: { yasar: -2, deniz: -2 } }]),
  K('s2n_fishnight', 'deck', { night: true, ...S2 }, [
    'Levan gece ışık tutup kalamar avlamayı öneriyor. Projektör yakıt yer ama kalamar bol.',
    'Levan suggests jigging for squid with a lamp at night. The searchlight burns fuel, but squid are plentiful.'],
    ['Deneyin', 'Try it', { u: -3, f: 6, fKind: 'fish', mo: { levan: 4 } }],
    ['Yakıt yok', 'No fuel to spare', { mo: { levan: -2 } }]),
  K('s2n_cry', 'deck', { night: true, ...S2 }, [
    'Gece Hamdi\'yi güvertede yalnız buldun. Gözleri kızarmış. "Karım telefonu açmıyor kaptan. Üç gündür."',
    'At night you find Hamdi alone on deck, eyes red. "My wife won\'t pick up, captain. Three days now."'],
    ['Yanında kal', 'Stay with him', { t: { hamdi: 8 }, mo: { hamdi: 3 } }],
    ['"Toparlan, adamların sana bakıyor"', '"Pull yourself together, your men look to you"', { t: { hamdi: -3 }, m: 1 }]),
  K('s2n_lights2', 'deck', { night: true, ...S2 }, [
    'Limanın ışıkları gece daha yakın görünüyor. Deniz bir saattir küpeştede, oraya bakıyor.',
    'The harbour lights look closer at night. Deniz has been at the rail for an hour, staring at them.'],
    ['Yanına git', 'Go to him', { t: { deniz: 4 }, mo: { deniz: 3 } }],
    ['Nöbetçiye göz kulak olmasını söyle', 'Tell the watch to keep an eye on him', { t: { deniz: -2 }, m: 1 }])
];
