// 1. evre (1–30. gün): düzen kurma. Gemide bir hayat kurulur; nöbet, temizlik, ilk kırgınlıklar.
// K(id, konuşan, seçenekler, [tr, en], [sol tr, sol en, sol fx], [sağ tr, sağ en, sağ fx])
export const K = (id, speaker, o, text, L, R) => ({
  id, speaker, ...o, text: { tr: text[0], en: text[1] },
  left: { label: { tr: L[0], en: L[1] }, fx: L[2] }, right: { label: { tr: R[0], en: R[1] }, fx: R[2] }
});
const S1 = { minDay: 2, maxDay: 30 };

export const CARDS_S1 = [
  K('s1_watch', 'hamdi', S1, [
    'Hamdi bir nöbet çizelgesi hazırlamış: gece dörder saat, herkes sırayla. "Kaptan da çizelgede olsun mu?"',
    'Hamdi has drawn up a watch rota: four hours a night, everyone in turn. "Should the captain be on it too?"'],
    ['Evet, ben de nöbet tutarım', 'Yes, I will stand watch too', { t: { all: 4 }, hp: {}, m: 2, set: 'captainWatch' }],
    ['Kaptan nöbet tutmaz', 'The captain does not stand watch', { t: { hamdi: 3, levan: -3, deniz: -3 } }]),
  K('s1_inventory', 'yasar', S1, [
    'Yaşar kileri baştan sayalım diyor: "Neyin ne kadar kaldığını bilmeden pay yapamam." Bütün gün sürer.',
    'Yaşar wants to count the pantry from scratch: "I can\'t ration without knowing what\'s left." It will take all day.'],
    ['Say, herkes yardım etsin', 'Count it, everyone helps', { f: 3, fKind: 'cans', m: -1, mo: { yasar: 4 } }],
    ['Gerek yok, göz kararı yeter', 'No need, eyeball it', { mo: { yasar: -3 }, t: { yasar: -2 } }]),
  K('s1_garbage', 'hamdi', S1, [
    'Çöpler kıçta birikmiş, koku başladı. Denize atmak yasak; liman başkanlığı ancak para karşılığı çöp teknesi gönderiyor.',
    'Rubbish is piling up at the stern and it has begun to smell. Dumping at sea is banned; the harbour master will only send a garbage boat for a fee.'],
    ['Parasını öde, kuralına uy', 'Pay the fee, follow the rules', { c: -4, m: 2 }],
    ['Gece gizlice denize at', 'Dump it secretly at night', { m: 1, set: 'dumped', h: -1, chain: { id: 's1c_dumped', in: 3 } }]),
  K('s1c_dumped', 'radio', { chainOnly: true }, [
    'Sahil güvenlik telsizle arıyor: "Geminizin çevresinde çöp tespit ettik. Açıklama bekliyoruz."',
    'The coast guard calls on the radio: "We have spotted rubbish around your ship. We expect an explanation."'],
    ['Suçu üstüne al, cezayı öde', 'Take the blame, pay the fine', { c: -8, t: { all: 3 } }],
    ['"Bizden değil" de', '"It is not ours"', { set: 'hidTruth', t: { deniz: -3 } }]),
  K('s1_laundry', 'levan', S1, [
    'Levan deniz suyuyla çamaşır yıkamış; herkesin tulumu tuzdan kaskatı. "Tatlı su verirsen düzgün yıkarım kaptan."',
    'Levan has washed the laundry in seawater; everyone\'s overalls are stiff with salt. "Give me fresh water and I\'ll do it properly, captain."'],
    ['Biraz tatlı su ver', 'Give him some fresh water', { w: -3, m: 3, mo: { levan: 2 } }],
    ['Tuzlu da olur', 'Salty will do', { hp: { all: -1 }, mo: { levan: -1 } }]),
  K('s1_dolphins', 'deniz', S1, [
    'Deniz koşarak geldi: "Kaptan, pruvada yunuslar var!" Herkes küpeşteye toplandı.',
    'Deniz comes running: "Captain, dolphins at the bow!" Everyone gathers at the rail.'],
    ['Çalışmayı bırakın, izleyin', 'Stop work, watch them', { m: 5, r: { 'deniz|hamdi': 3 } }],
    ['Beş dakika, sonra işbaşına', 'Five minutes, then back to work', { m: 2, t: { hamdi: 2 } }]),
  K('s1_barber', 'yasar', S1, [
    'Yaşar bir makas bulmuş: "Gemi berberi açıldı! İlk tıraş kaptana." Herkes gülüyor.',
    'Yaşar has found a pair of scissors: "The ship\'s barber is open! First cut for the captain." Everyone laughs.'],
    ['Otur, kestir', 'Sit down, get a cut', { m: 4, t: { yasar: 4 } }],
    ['Şimdi sırası değil', 'Not now', { mo: { yasar: -3 } }]),
  K('s1_tavla', 'hamdi', S1, [
    'Hamdi akşam için tavla turnuvası önerdi: kazanan bir hafta bulaşıktan muaf. Deniz katılmak istemiyor.',
    'Hamdi proposes a backgammon tournament tonight: the winner is off dish duty for a week. Deniz doesn\'t want to play.'],
    ['Deniz\'i de katılmaya ikna et', 'Talk Deniz into joining', { m: 4, r: { 'deniz|hamdi': 5 }, mo: { deniz: -1 } }],
    ['İsteyen oynasın', 'Whoever wants to, plays', { m: 3, r: { 'deniz|hamdi': -2 } }]),
  K('s1_medkit', 'deniz', S1, [
    'Deniz ecza dolabını açtı: ağrı kesici az, antibiyotik yok, sargı bezi var. "Kaptan, bunu acenteye bildirelim mi?"',
    'Deniz has opened the medicine cabinet: few painkillers, no antibiotics, some bandages. "Captain, should we report it to the agent?"'],
    ['Resmî yazıyla iste', 'Request it in writing', { c: -3, hp: { all: 3 }, chain: { id: 's1c_meds', in: 4 } }],
    ['İdare ederiz', 'We\'ll manage', { mo: { deniz: -2 } }]),
  K('s1c_meds', 'agent', { chainOnly: true }, [
    'Acentenin botu bir kutu ilaç getirdi. Faturası armatöre yazılacakmış, "şimdilik".',
    'The agent\'s launch brings a box of medicine. The bill goes to the owner, "for now".'],
    ['Teşekkür et', 'Thank them', { hp: { all: 6 }, m: 2 }],
    ['Faturanın bir kopyasını iste', 'Ask for a copy of the bill', { hp: { all: 6 }, set: 'paperTrail', t: { riza: 2 } }]),
  K('s1_cat', 'levan', S1, [
    'Bir yük teknesinden atlayan kedi demir zincirine tırmanmış, güverteye çıkmış. Levan kucağına almış: "Kalsın mı kaptan?"',
    'A cat that jumped off a barge has climbed the anchor chain onto the deck. Levan holds it: "Can it stay, captain?"'],
    ['Kalsın, adı Demir olsun', 'It stays, call it Anchor', { m: 6, f: -1, set: 'cat', mo: { levan: 4 } }],
    ['Fareleri yesin ama besleme', 'Let it eat the rats, but don\'t feed it', { m: 2, set: 'cat' }]),
  K('s1_paint', 'hamdi', S1, [
    'Hamdi pas tutmuş küpeşteyi boyamak istiyor. Ambarda yarım varil boya var. "Boş durmaktan iyidir."',
    'Hamdi wants to paint the rusting rail. There is half a drum of paint in the hold. "Better than sitting idle."'],
    ['Boyayın', 'Paint it', { h: 4, m: 2, hp: { hamdi: -2, levan: -2 } }],
    ['Boya ileride lazım olur', 'We may need the paint later', { t: { hamdi: -2 } }]),
  K('s1_phone', 'deniz', S1, [
    'Deniz\'in telefonu tek bağlantımız. Şarj için jeneratörün çalışması lazım; herkes ailesini aramak istiyor.',
    'Deniz\'s phone is our only link. It needs the generator to charge, and everyone wants to call home.'],
    ['Herkese beşer dakika sıra', 'Five minutes each, in turn', { u: -2, m: 5, r: { 'deniz|hamdi': 2, 'deniz|levan': 2 } }],
    ['Telefon yalnız acil durum için', 'Phone for emergencies only', { mo: { all: -3 }, t: { deniz: 2 } }]),
  K('s1_fishermen', 'levan', S1, [
    'Bir balıkçı kayığı yanaştı. Sigara karşılığı iki kova istavrit veriyorlar.',
    'A fishing boat comes alongside. They offer two buckets of horse mackerel for cigarettes.'],
    ['Değiş, sigarayı ver', 'Trade, hand over the cigarettes', { f: 6, fKind: 'fish', mo: { riza: -3, hamdi: -3 } }],
    ['Sigara dokunulmaz', 'The cigarettes are untouchable', { mo: { riza: 2, hamdi: 2 } }]),
  K('s1_routine', 'captain', S1, [
    'Jurnale bakıyorsun: günler birbirine karışmaya başladı. Sabah toplantısı ile günü başlatsan mı?',
    'You look at the log: the days are starting to blur. Should you start each day with a morning muster?'],
    ['Her sabah 08.00\'de toplantı', 'Muster every morning at 08:00', { t: { hamdi: 3, riza: 2 }, m: 2, set: 'muster' }],
    ['Herkes kendi saatinde', 'Everyone on their own time', { mo: { levan: 2, deniz: 2 }, t: { hamdi: -3 } }]),
  K('s1_bilge', 'riza', S1, [
    'Rıza: "Sintine doluyor. Pompayı jeneratöre bağlarsam yakıt gider; elle basarsak iki kişi bütün gün uğraşır."',
    'Rıza: "The bilge is filling. If I hook the pump to the generator we burn fuel; by hand it\'s two men all day."'],
    ['Jeneratörle bas', 'Pump with the generator', { u: -4, h: 4 }],
    ['Elle basın', 'Pump it by hand', { h: 4, hp: { levan: -3, hamdi: -3 }, mo: { levan: -2 } }]),
  K('s1_recipe', 'yasar', S1, [
    'Yaşar mercimekle bulguru karıştırıp yeni bir yemek uydurmuş. "Adını kaptan koysun!"',
    'Yaşar has invented a new dish of lentils and bulgur. "Let the captain name it!"'],
    ['"Demir yeri köftesi"', '"Anchorage kofte"', { m: 4, mo: { yasar: 5 } }],
    ['Tadına bak, tuzunu düzelt', 'Taste it, fix the salt', { m: 2, t: { yasar: 2 } }]),
  K('s1_letter', 'hamdi', S1, [
    'Hamdi\'nin oğlu mesaj atmış: okulda babasının "hapiste" olduğunu söylemişler. Hamdi kimseyle konuşmuyor.',
    'Hamdi\'s son has messaged: at school they say his father is "in prison". Hamdi won\'t speak to anyone.'],
    ['Oğluna sen bir ses kaydı gönder', 'Send his son a voice message yourself', { t: { hamdi: 8 }, mo: { hamdi: 5 } }],
    ['Onu kendi haline bırak', 'Leave him be', { mo: { hamdi: -3 } }]),
  K('s1_rope', 'levan', S1, [
    'Levan eski halatlardan bir hamak örmüş. Güvertede kurmak istiyor; Hamdi "gemi tatil köyü değil" diyor.',
    'Levan has woven a hammock from old rope. He wants to hang it on deck; Hamdi says "this is no holiday camp".'],
    ['Kursun, herkes sırayla yatsın', 'Hang it, everyone takes turns', { m: 3, t: { hamdi: -3 }, r: { 'hamdi|levan': -3 } }],
    ['Hamdi haklı, kaldır', 'Hamdi is right, take it down', { t: { hamdi: 3, levan: -4 }, r: { 'hamdi|levan': -2 } }]),
  K('s1_journalist', 'radio', S1, [
    'Telsize bir gazeteci girdi: "Gemide kaç kişi var, durumunuz ne?" Acente kimseyle konuşmamanızı istemişti.',
    'A journalist comes on the radio: "How many are aboard, how are you?" The agent asked you not to speak to anyone.'],
    ['Kısa ve doğru bilgi ver', 'Give brief, true information', { set: 'media', m: 3, t: { deniz: 4 } }],
    ['Kapat', 'Switch off', { t: { deniz: -3 } }]),
  K('s1_sun', 'deniz', { ...S1, wx: 'clear' }, [
    'Güverte çalışmasında Deniz güneş çarpmış gibi; başı dönüyor. Bugün hava çok sıcak.',
    'Deniz seems sunstruck from working on deck; his head is spinning. It is very hot today.'],
    ['Gün ortası çalışma yasak', 'No work at midday', { hp: { all: 3 }, m: 1 }],
    ['Su içsin, devam etsin', 'Let him drink and carry on', { w: -2, hp: { deniz: -5 }, t: { deniz: -3 } }]),
  K('s1_radio_music', 'deniz', S1, [
    'Deniz eski bir radyoyu tamir etmiş; akşamları salonda müzik çalabilir. Pil yiyor.',
    'Deniz has fixed an old radio; it could play music in the mess at night. It eats batteries.'],
    ['Akşamları açalım', 'Play it in the evenings', { u: -1, m: 5, mo: { deniz: 3 } }],
    ['Haber saatinde aç, o kadar', 'Only for the news', { m: 1, t: { riza: 2 } }]),

  // ---------- 1. evre gece ----------
  K('s1n_cold', 'deck', { night: true, ...S1 }, [
    'Gece serin, kamaralar nemli. Battaniyeler yetmiyor; Levan ile Deniz salonda uyumak istiyor.',
    'The night is cool, the cabins damp. Not enough blankets; Levan and Deniz want to sleep in the mess.'],
    ['Salonda yatsınlar', 'Let them sleep in the mess', { mo: { levan: 3, deniz: 3 }, t: { yasar: -2 } }],
    ['Herkes kendi kamarasında', 'Everyone in their own cabin', { hp: { levan: -2, deniz: -2 } }]),
  K('s1n_boat', 'deck', { night: true, ...S1 }, [
    'Nöbetçi bağırdı: karanlıkta ışıksız bir tekne gemiye yaklaşıyor. Belki hırsız, belki kaçakçı.',
    'The watch shouts: an unlit boat is approaching in the dark. Thieves, maybe, or smugglers.'],
    ['Projektörü yak, bağır', 'Light the searchlight, shout', { u: -2, m: 2, t: { hamdi: 2 } }],
    ['Sessiz kalın, izleyin', 'Keep quiet, watch', { m: -2, chain: { id: 's1c_stolen', in: 1 } }]),
  K('s1c_stolen', 'hamdi', { chainOnly: true }, [
    'Sabah fark edildi: kıçtaki can salı ve iki varil mazot yok. Gece tekne bunları almış.',
    'Morning reveals it: the liferaft and two drums of diesel are gone from the stern. The boat took them in the night.'],
    ['Liman başkanlığına bildir', 'Report it to the harbour master', { u: -6, t: { all: 2 } }],
    ['Nöbetçiyi sorgula', 'Question the watchman', { u: -6, t: { levan: -5 }, r: { 'hamdi|levan': -4 } }]),
  K('s1n_stars', 'deck', { night: true, ...S1 }, [
    'Gökyüzü açık, yıldızlar çok parlak. Rıza güvertede sigarasını içiyor, seni yanına çağırıyor.',
    'The sky is clear, the stars very bright. Rıza is smoking on deck and calls you over.'],
    ['Yanına otur', 'Sit with him', { t: { riza: 6 }, mo: { riza: 4 } }],
    ['"Uyu Rıza, yarın iş var"', '"Get some sleep, Rıza, work tomorrow"', { t: { riza: -2 } }]),
  K('s1n_snore', 'yasar', { night: true, ...S1 }, [
    'Yaşar\'ın horlaması koridoru inletiyor. Deniz kapıyı tekmeledi, Yaşar kırıldı.',
    'Yaşar\'s snoring shakes the corridor. Deniz kicked his door; Yaşar is hurt.'],
    ['Deniz\'i özür dilemeye gönder', 'Send Deniz to apologise', { r: { 'deniz|yasar': 6 }, t: { deniz: -2 } }],
    ['Yaşar\'ı boş kamaraya taşı', 'Move Yaşar to an empty cabin', { r: { 'deniz|yasar': -3 }, mo: { yasar: -3 } }]),
  K('s1n_call', 'deck', { night: true, ...S1 }, [
    'Gece yarısı Levan\'ın kamarasından ağlama sesi geliyor; telefonda annesiyle konuşuyor.',
    'Past midnight, crying from Levan\'s cabin; he is on the phone with his mother.'],
    ['Kapıyı çal', 'Knock on the door', { t: { levan: 5 }, mo: { levan: 3 } }],
    ['Rahatsız etme', 'Don\'t disturb him', { mo: { levan: -1 } }]),
  K('s1n_anchor', 'deck', { night: true, ...S1 }, [
    'Gece rüzgâr döndü, zincir gıcırdıyor. Demir tutuyor mu, emin değilsin.',
    'The wind backs in the night and the chain is groaning. You are not sure the anchor is holding.'],
    ['Herkesi kaldır, kontrol et', 'Wake everyone, check it', { m: -3, hp: { all: -1 }, h: 3 }],
    ['Sen tek başına kontrol et', 'Check it alone', { h: 2, set: 'captainWatch' }]),
  K('s1n_dream', 'captain', { night: true, ...S1 }, [
    'Rüyanda gemi limana yanaşıyor, iskelede aileler bekliyor. Uyandığında güverte karanlık.',
    'In your dream the ship berths and families wait on the quay. When you wake, the deck is dark.'],
    ['Rüyayı sabah anlat', 'Tell them the dream in the morning', { m: 3, t: { all: 1 } }],
    ['Kendine sakla', 'Keep it to yourself', {}])
];
