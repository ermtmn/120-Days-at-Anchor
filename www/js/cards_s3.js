// 3. evre (81–140. gün): sonbahar, şüphe ve tükenmişlik. Kış kartları (Sn) 4. evrede gelir.
import { K } from './cards_s1.js';
const S3 = { minDay: 81, maxDay: 140 };
const SN = (a, b = 199) => ({ minDay: a, maxDay: b });

export const CARDS_S3 = [
  K('s3_cold', 'riza', SN(141, 175), [
    'Kış geldi. Kamaralar buz gibi. Rıza: "Jeneratörü gece de çalıştırırsak ısınırız ama mazot iki haftada biter."',
    'Winter has come. The cabins are freezing. Rıza: "If we run the generator at night too we stay warm, but the diesel is gone in two weeks."'],
    ['Gece de çalıştır', 'Run it at night too', { u: -6, hp: { all: 3 }, m: 3 }],
    ['Herkes salonda, tek odayı ısıtalım', 'Everyone in the mess, heat one room', { u: -2, m: -1, r: { 'hamdi|levan': 3, 'deniz|hamdi': 3, 'riza|yasar': 2 } }]),
  K('s3_coup', 'hamdi', { minDay: 85, maxDay: 115, lowTrust: 50 }, [
    'Hamdi salonun ortasında: "Bu adam bizi buraya hapsetti. Bundan sonra kararları oylarla alacağız." Kimse ses çıkarmıyor.',
    'Hamdi in the middle of the mess: "This man has locked us up here. From now on we decide by vote." Nobody speaks.'],
    ['Kabul et: oylama olsun', 'Accept: let there be a vote', { t: { all: 5, hamdi: 6 }, set: 'votes', m: 2 }],
    ['"Gemiyi ben teslim alacağım, ben teslim edeceğim"', '"I took command of this ship and I will hand her over"', { t: { hamdi: -10, riza: 3, yasar: 3 }, r: { 'hamdi|riza': -5 } }]),
  K('s3_collapse', 'yasar', S3, [
    'Yaşar mutfakta yere yığıldı. Nefes alıyor ama kalkamıyor. Deniz nabzını sayıyor.',
    'Yaşar has collapsed in the galley. He is breathing but cannot get up. Deniz is counting his pulse.'],
    ['Hemen tahliye iste', 'Request evacuation at once', { leave: ['yasar'], m: -8, t: { all: 5 } }],
    ['Kamarasına taşıyın, bakalım', 'Carry him to his cabin, we\'ll see', { hp: { yasar: -6 }, t: { yasar: -2 }, mo: { all: -2 } }]),
  K('s3_inspection', 'agent', S3, [
    'Sigorta şirketinden bir eksper gemiyi görmeye geliyor. Bakımlı bir gemi durduk yere batmaz; onu ikna etmemiz lazım.',
    'A surveyor from the insurance company is coming to see the ship. A well-kept ship does not sink by herself; we need to convince him.'],
    ['Herkes temizliğe', 'Everyone cleans', { h: 6, hp: { all: -3 }, m: 3, set: 'shine' }],
    ['Gördüğü gibi görsün', 'Let him see her as she is', { m: -1 }]),
  K('s3_snow', 'deniz', SN(165), [
    'Sabah güverte bembeyaz: kar yağmış. Deniz kartopu atıyor, Levan karşılık veriyor; Hamdi bile gülüyor.',
    'The deck is white this morning: it snowed. Deniz throws a snowball, Levan fires back; even Hamdi laughs.'],
    ['Sen de katıl', 'Join in', { m: 8, t: { all: 2 }, r: { 'deniz|hamdi': 5, 'deniz|levan': 4 } }],
    ['"Kar suyunu toplayın"', '"Collect the snowmelt"', { w: 5, m: 3 }]),
  K('s3_lastfish', 'levan', S3, [
    'Levan son oltasını da kaybetti; misina koptu. "Kaptan, yedek yok. Halat liflerinden misina bükebilirim, bir hafta sürer."',
    'Levan has lost his last hook; the line snapped. "Captain, there are no spares. I can twist a new line from rope fibre; it\'ll take a week."'],
    ['Misinayı bük', 'Twist the line', { hp: { levan: -2 }, f: 4, fKind: 'fish', mo: { levan: 3 } }],
    ['Balıkçılardan olta iste', 'Ask the fishermen for hooks', { c: -3, f: 2, fKind: 'fish' }]),
  K('s3_goodbye', 'riza', S3, [
    'Rıza, makine dairesinin kapısına herkesin adını kazımış. "Biz buradaydık, unutulmasın."',
    'Rıza has carved everyone\'s name into the engine-room door. "We were here; let it not be forgotten."'],
    ['Kaptanın adını da kazı', 'Carve the captain\'s name too', { t: { riza: 6 }, m: 4 }],
    ['Kazıma, daha buradayız', 'Don\'t carve it, we are still here', { t: { riza: -5 } }]),
  K('s3_family_visit', 'radio', S3, [
    'Liman başkanlığı ailelerin botla gelip gemiyi uzaktan görmesine izin verdi. Hamdi\'nin oğlu ve Rıza\'nın kızı geliyor.',
    'The harbour master allows families to come out by boat and see the ship from a distance. Hamdi\'s son and Rıza\'s daughter are coming.'],
    ['Herkes güverteye, el sallasın', 'All hands on deck to wave', { m: 10, mo: { hamdi: 6, riza: 6, levan: -3 } }],
    ['Levan\'ın da annesine video çekelim', 'Film a video for Levan\'s mother too', { m: 8, mo: { levan: 5, hamdi: 4, riza: 4 }, u: -1 }]),
  K('s3_ration_final', 'yasar', S3, [
    'Yaşar: "Kalan erzakla ancak yirmi gün gideriz. Payları şimdi azaltırsak sona kadar yeter."',
    'Yaşar: "What\'s left lasts twenty days at best. If we cut the rations now, it will last to the end."'],
    ['Payları şimdiden kıs', 'Cut the rations now', { m: -5, hp: { all: -2 }, f: 6 }],
    ['Tam pay, şansımızı deneriz', 'Full rations, we take our chances', { m: 3 }]),
  K('s3_media_boat', 'deniz', S3, [
    'Bir televizyon ekibi teknesiyle geminin etrafında dolanıyor. Deniz canlı yayına bağlanmak istiyor.',
    'A TV crew circles the ship in a boat. Deniz wants to go live.'],
    ['Konuş, her şeyi anlat', 'Speak, tell them everything', { set: 'media', m: 5, t: { deniz: 5, hamdi: -3 } }],
    ['Sadece kaptan konuşsun', 'Only the captain speaks', { set: 'media', t: { deniz: -3, hamdi: 3 } }]),
  K('s3_mutual', 'hamdi', S3, [
    'Hamdi yanına geldi, şapkasını eline aldı: "Kaptan, geçen ay sana çok yüklendim. Haksızlık ettim."',
    'Hamdi comes over, cap in hand: "Captain, I came down on you hard last month. I was unfair."'],
    ['Elini sık', 'Shake his hand', { t: { hamdi: 8 }, m: 3 }],
    ['"Önemli olan şimdi"', '"What matters is now"', { t: { hamdi: 4 } }]),
  K('s3_ice', 'riza', SN(158), [
    'Gece don yaptı, tatlı su borusu çatladı. Rıza tamir edebilir ama ellerini dondurmadan zor.',
    'It froze in the night and the fresh-water pipe has split. Rıza can fix it, but not without freezing his hands.'],
    ['Rıza tamir etsin, sen yardım et', 'Rıza fixes it, you help', { w: -2, t: { riza: 5 }, hp: { riza: -3 } }],
    ['Bidonlarla idare edin', 'Make do with jerrycans', { w: -8 }]),
  K('s3_will', 'yasar', S3, [
    'Yaşar bir zarf verdi: "Bana bir şey olursa bunu kızıma ver kaptan." İçinde birikmiş üç maaş bordrosu var.',
    'Yaşar hands you an envelope: "If anything happens to me, give this to my daughter, captain." Inside are three unpaid payslips.'],
    ['"Kendin vereceksin"', '"You\'ll give it to her yourself"', { t: { yasar: 6 }, mo: { yasar: 4 } }],
    ['Sakla, söz ver', 'Keep it safe, promise', { t: { yasar: 4 } }]),
  K('s3_newowner', 'radio', { minDay: 190, maxDay: 199, need: 'wages' }, [
    'Gemiyi devralacak şirket telsizde. Mürettebata iş teklif ediyor: onarımdan sonra gemide kalmak isteyen kalabilir.',
    'The company taking over the ship is on the radio. They offer the crew jobs: anyone who wants to stay with her after the repairs can.'],
    ['Herkes kendi karar versin', 'Let everyone decide for themselves', { m: 6, t: { all: 4 } }],
    ['"Önce paramızı görelim"', '"First we see our money"', { t: { hamdi: 5, riza: 4 }, m: 2 }]),
  K('s3_count', 'deniz', S3, [
    'Deniz salonun duvarına bir çizelge asmış; her gün bir çentik. "Az kaldı" yazmış altına.',
    'Deniz has pinned a chart to the mess wall; a notch for every day. Below he has written "Not long now".'],
    ['Her akşam birlikte çentik atın', 'Mark the notch together every evening', { m: 5 }],
    ['Kaldır, umut bağlamayalım', 'Take it down, let\'s not count on it', { m: -4, t: { deniz: -4 } }]),
  K('s3_engine_last', 'riza', S3, [
    'Rıza: "Ana makineyi bir kez çalıştırmak istiyorum. Pervane midyeden kilitli, bizi yürütmez. Yalnız sesini duymak için." Yakıt harcar.',
    'Rıza: "I want to start the main engine once. The propeller is locked with mussels, she won\'t move us. Just to hear her." It will burn fuel.'],
    ['Çalıştır', 'Start her', { u: -5, mo: { riza: 10 }, m: 4 }],
    ['Yakıt yok Rıza', 'No fuel, Rıza', { mo: { riza: -5 } }]),

  // ---------- 3. evre gece ----------
  K('s3n_freeze', 'deck', { night: true, ...SN(155) }, [
    'Gece eksi derece. Levan battaniyesini Deniz\'e vermiş, kendisi titriyor.',
    'Below freezing tonight. Levan has given his blanket to Deniz and is shivering himself.'],
    ['Kendi battaniyeni Levan\'a ver', 'Give Levan your own blanket', { t: { levan: 7 }, hp: { levan: 3 }, r: { 'deniz|levan': 4 } }],
    ['Herkes salonda sırt sırta', 'Everyone back to back in the mess', { hp: { all: 1 }, r: { 'deniz|levan': 4, 'hamdi|levan': 2 } }]),
  K('s3n_flare', 'deck', { night: true, ...S3 }, [
    'Gece ufukta bir işaret fişeği. Biri yardım istiyor; bizim filika çalışıyor ama deniz sert.',
    'A distress flare on the horizon at night. Someone needs help; our lifeboat runs, but the sea is rough.'],
    ['Filikayı indir, git', 'Lower the boat and go', { hp: { hamdi: -5, levan: -5 }, t: { all: 5 }, m: 6, u: -3 }],
    ['Sahil güvenliğe bildir', 'Report it to the coast guard', { m: 1 }]),
  K('s3n_memories', 'deck', { night: true, ...S3 }, [
    'Gece salonda kimse uyumuyor. Herkes ilk günü anlatıyor: "Üç gün" denilen o sabahı.',
    'Nobody sleeps in the mess tonight. Everyone is telling the story of the first day: the morning they said "three days".'],
    ['Sen de anlat', 'Tell yours too', { t: { all: 3 }, m: 4 }],
    ['Dinle', 'Listen', { m: 3 }]),
  K('s3n_hamdi_door', 'hamdi', { night: true, ...S3, lowTrust: 45 }, [
    'Hamdi gece kamarana geldi, kapıyı kilitledi: "Kaptan, son günlerde dümen bende olsun. Sen yorgunsun."',
    'Hamdi comes to your cabin at night and locks the door: "Captain, let me take the helm these last days. You\'re tired."'],
    ['"Hayır" de, kapıyı aç', 'Say "no", open the door', { t: { hamdi: -8 }, r: { 'hamdi|riza': 3 } }],
    ['Yetkiyi paylaş', 'Share the command', { t: { hamdi: 8, deniz: -4, levan: -3 }, set: 'hamdiCommand' }]),
  K('s3n_aurora', 'deck', { night: true, ...S3 }, [
    'Gece rüzgâr dindi, deniz ayna gibi. Ay ışığı güverteye vuruyor. Nöbetçi Deniz seni çağırdı: "Bakın kaptan."',
    'The wind dropped in the night; the sea is a mirror. Moonlight falls on the deck. Deniz, on watch, calls you: "Look, captain."'],
    ['Birlikte izleyin', 'Watch it together', { mo: { deniz: 5 }, t: { deniz: 3 } }],
    ['"Nöbetine dikkat et"', '"Mind your watch"', { t: { deniz: -2 } }])
];
