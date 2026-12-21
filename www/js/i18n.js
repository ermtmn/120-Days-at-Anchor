// Arayüz metinleri (TR + EN)
export const STR = {
  tr: {
    title: 'Demirde',
    subtitle: 'Hacizli gemide 120 gün hayatta kal',
    captainName: 'Kaptanın adı', gender: 'Cinsiyet', male: 'Erkek', female: 'Kadın',
    shipName: 'Geminin adı', shipPh: 'örn. Lodos', start: 'Komutayı al', cont: 'Devam et', newGame: 'Yeni oyun',
    day: 'Gün', of: '/', proto: 'Prototip: 10 gün',
    res: { f: 'Yiyecek', w: 'Su', u: 'Yakıt', c: 'Nakit', h: 'Gövde', m: 'Moral' },
    crew: {
      riza: ['Rıza', 'Başmakinist'], hamdi: ['Hamdi', 'Lostromo'], yasar: ['Yaşar', 'Aşçı'],
      levan: ['Levan', 'Gemici'], deniz: ['Deniz', 'Stajyer']
    },
    speakers: { agent: 'Acente (telsiz)', radio: 'Telsiz', deck: 'Güverte', captain: 'Kaptan kamarası' },
    cargo: { cement: 'çuvallı çimento', corn: 'dökme mısır', scrap: 'hurda demir', rebar: 'inşaat demiri' },
    morning: 'Sabah raporu', anchorage: 'Port Azaleasan demir yeri', toDecisions: 'Güne başla',
    news: {
      first: 'Haciz kararı dün tebliğ edildi. Gece jeneratör durdu, gemi karanlık. Rıza seni bekliyor.',
      rain: 'Gökyüzü kurşun rengi, yağmur başlıyor. Ambar kapaklarını kontrol edin, su toplamak için fırsat.',
      cloudy: 'Hava kapalı. Liman grilikler içinde kayboldu, rüzgâr serinledi.',
      calm: 'Deniz çarşaf gibi. Limanda hayat akıyor, sizin için akmıyor.',
      fog: 'Sabah sisi limanı yuttu. Siren sesleri geliyor.',
      gulls: 'Martılar güverteye dadandı. Yaşar onlara kızgın.',
      heat: 'Güneş erken bastırdı. Güverte demiri el yakıyor.',
      ferry: 'Bir yolcu feribotu yanınızdan geçti. Yolcular el salladı.',
      radio: 'Telsizde başka bir geminin kaptanı moral verdi: "Dayanın."'
    },
    leftShip: n => `${n} gece gemiyi terk etti.`,
    changes: 'Dünden bugüne',
    eveningTitle: 'Akşam payı', eveningText: 'Kumanyayı nasıl paylaştıracaksın?',
    equal: ['Eşit pay', 'Herkese aynı'], half: ['Yarım pay', 'Stok uzar, moral ve sağlık düşer'],
    workers: ['Çalışana öncelik', 'Hamdi ve Levan memnun, Yaşar ve Deniz değil'],
    swipeHint: 'Kartı sağa veya sola kaydır',
    end: {
      proto: ['Prototip sonu', 'Onuncu güne ulaştın. Tam oyunda bu yolculuk 120 gün sürecek.'],
      mutiny: ['İsyan', 'Mürettebat sana güvenmiyor. Hamdi dümeni ele aldı, sen kamarandasın.'],
      evacuation: ['Tahliye', 'Liman başkanlığı herkesi gemiden indirdi. Gemi kaderine terk edildi.'],
      alone: ['Yalnız kaptan', 'Herkes gitti. Gemide bir sen kaldın.'],
      blackmarket: ['Karaçarşı', 'Sahil güvenlik gece gemiye çıktı. Kaçak takaslar ortaya çıktı.']
    },
    journal: 'Kaptanın jurnali', survived: 'Dayanılan gün', avgTrust: 'Ortalama güven', crewLeft: 'Gemide kalan',
    again: 'Tekrar oyna',
    tabs: { deck: 'Güverte', crew: 'Mürettebat', hold: 'Kumanya', log: 'Jurnal', settings: 'Ayarlar' },
    pantry: { fish: 'Taze balık', potato: 'Patates', onion: 'Soğan', rice: 'Pirinç', pasta: 'Makarna', flour: 'Un', bulgur: 'Bulgur', lentil: 'Mercimek', cans: 'Konserve', oil: 'Ayçiçek yağı', sugar: 'Şeker', tea: 'Çay' },
    units: { kg: 'kg', l: 'lt', pcs: 'adet' },
    fresh: 'Taze (soğuk oda)', dry: 'Kuru erzak', tanks: 'Tanklar', foodDays: n => `Yiyecek yaklaşık ${n} gün yeter`, noTea: 'Çay bitti, moral düşüyor',
    waterTank: 'Tatlı su', fuelTank: 'Mazot', daysLeft: n => `~${n} gün`, coldOff: 'Jeneratör kapalı: soğuk oda çalışmıyor, taze yiyecek bozuluyor',
    questsTitle: 'Görevler', daily: 'Günlük', weekly: 'Haftalık', claim: 'Ödülü al', claimed: 'Alındı', weekN: n => `${n}. hafta`, resetDaily: 'Yarın sabah yenilenir', resetWeekly: d => `${d} gün sonra yenilenir`,
    quests: {
      d_cards: 'Bugün 2 olayı karara bağla', d_job: 'Bir iş başlat', d_fish: 'Levan balık tutsun', d_gen: 'Günü jeneratör açık bitir',
      d_equal: 'Akşam yemeğini eşit paylaştır', d_rain: 'Yağmur suyu topla', d_engine: 'Makine dairesine in', d_bridge: 'Köprüüstüne çık', d_mess: 'Salona uğra',
      w_jobs: 'Bu hafta 6 iş tamamla', w_cards: 'Bu hafta 10 olayı karara bağla', w_gen: '5 günü jeneratör açık bitir', w_fish: '3 kez balık tut', w_equal: '5 akşam eşit pay dağıt'
    },
    records: 'Kayıtlar', diag: 'Tanılama', diagEmpty: 'Hata kaydı yok', diagClear: 'Temizle',
    trust: 'Güven', morale: 'Moral', health: 'Sağlık', leftTag: 'Gemide değil',
    holdTitle: 'Kumanya', cargoLabel: 'Ambardaki yük', crewTitle: 'Mürettebat', aboard: 'gemide',
    logTitle: 'Kaptanın jurnali', logEmpty: 'Henüz bir karar yok.', rationLog: 'Akşam payı',
    settingsTitle: 'Ayarlar', music: 'Müzik', ambience: 'Deniz ve gemi sesleri', language: 'Dil', haptics: 'Titreşim', on: 'Açık', off: 'Kapalı',
    restart: 'Yeni oyuna başla', restartQ: 'Mevcut oyun silinecek. Emin misin?', privacy: 'Gizlilik ve destek',
    version: 'Sürüm', night: 'Gece', dayTime: 'Gündüz', backToDeck: 'Güverteye dön',
    jobs: {
      gen: ['Jeneratörü çalıştır', 'Rıza makine dairesine iner ve jeneratörü çalıştırır. Işıklar yanar, soğuk oda korunur; her gün yakıt harcar.'],
      fish: ['Balık tut', 'Levan kıç küpeştesinden olta atar. Biraz yiyecek getirir. Günde bir kez.'],
      rain: ['Yağmur suyu topla', 'Deniz ambar kapaklarına branda gerer, varilleri doldurur. Biraz su getirir. Günde bir kez.']
    },
    jobDone: { gen: 'Jeneratör çalıştı, ışıklar yandı.', fish: 'Levan balıkla döndü.', rain: 'Variller doldu.' },
    duration: 'Süre', who: 'Kim', start2: 'Başlat', remainingL: 'Kalan', close: 'Kapat',
    rush: ['Acele ettir', 'Süre yarıya iner, kaza riski var'], boost: ['Reklam izle', 'Süre yarıya iner (test: reklamsız)'],
    state: { busy: 'Şu an başka bir işte', doneToday: 'Bugün yapıldı', unavailable: 'Şu an gerekmiyor', nocrew: 'Gemide değil' },
    accident: n => `${n} acele ederken yaralandı.`,
    endDay: 'Günü bitir', eventsWaiting: n => `${n} olay bekliyor`, ok: 'Tamam',
    notifTitle: '120 Days at Anchor',
    locs: { deck: 'Güverte', bridge: 'Köprüüstü', captain: 'Kaptan kamarası', cabins: 'Kamaralar', mess: 'Salon', engine: 'Makine', hold: 'Ambar' }
  },
  en: {
    title: '120 Days at Anchor',
    subtitle: 'Survive 120 days on an arrested ship',
    captainName: 'Captain\'s name', gender: 'Gender', male: 'Male', female: 'Female',
    shipName: 'Ship\'s name', shipPh: 'e.g. Lodos', start: 'Take command', cont: 'Continue', newGame: 'New game',
    day: 'Day', of: '/', proto: 'Prototype: 10 days',
    res: { f: 'Food', w: 'Water', u: 'Fuel', c: 'Cash', h: 'Hull', m: 'Morale' },
    crew: {
      riza: ['Rıza', 'Chief engineer'], hamdi: ['Hamdi', 'Bosun'], yasar: ['Yaşar', 'Cook'],
      levan: ['Levan', 'Deckhand'], deniz: ['Deniz', 'Cadet']
    },
    speakers: { agent: 'Agent (radio)', radio: 'Radio', deck: 'On deck', captain: 'Captain\'s cabin' },
    cargo: { cement: 'bagged cement', corn: 'bulk corn', scrap: 'scrap iron', rebar: 'rebar' },
    morning: 'Morning report', anchorage: 'Port Azaleasan anchorage', toDecisions: 'Start the day',
    news: {
      first: 'The arrest order was served yesterday. The generator died overnight and the ship is dark. Rıza is waiting for you.',
      rain: 'A leaden sky and the rain is coming. Check the hatch covers — a chance to catch water.',
      cloudy: 'Overcast. The port is lost in grey and the wind has turned cool.',
      calm: 'The sea is flat calm. Life goes on in the port, just not for you.',
      fog: 'Morning fog swallowed the port. Horns sound in the grey.',
      gulls: 'Gulls have taken over the deck. Yaşar is furious with them.',
      heat: 'The sun is up early. The deck plates burn to the touch.',
      ferry: 'A passenger ferry passed by. The passengers waved.',
      radio: 'Another ship\'s captain on the radio: "Hang in there."'
    },
    leftShip: n => `${n} left the ship overnight.`,
    changes: 'Since yesterday',
    eveningTitle: 'Evening rations', eveningText: 'How will you share out the food?',
    equal: ['Equal shares', 'Everyone the same'], half: ['Half rations', 'Stores last, morale and health drop'],
    workers: ['Workers first', 'Hamdi and Levan pleased, Yaşar and Deniz not'],
    swipeHint: 'Swipe the card left or right',
    end: {
      proto: ['End of prototype', 'You reached day ten. In the full game this voyage lasts 120 days.'],
      mutiny: ['Mutiny', 'The crew no longer trusts you. Hamdi has taken charge; you are confined to your cabin.'],
      evacuation: ['Evacuation', 'The harbour master took everyone off. The ship is left to its fate.'],
      alone: ['Lone captain', 'Everyone has gone. You are the only one left aboard.'],
      blackmarket: ['Black market', 'The coast guard boarded at night. The smuggling came to light.']
    },
    journal: 'Captain\'s log', survived: 'Days survived', avgTrust: 'Average trust', crewLeft: 'Crew aboard',
    again: 'Play again',
    tabs: { deck: 'Deck', crew: 'Crew', hold: 'Stores', log: 'Log', settings: 'Settings' },
    pantry: { fish: 'Fresh fish', potato: 'Potatoes', onion: 'Onions', rice: 'Rice', pasta: 'Pasta', flour: 'Flour', bulgur: 'Bulgur', lentil: 'Lentils', cans: 'Tinned food', oil: 'Sunflower oil', sugar: 'Sugar', tea: 'Tea' },
    units: { kg: 'kg', l: 'L', pcs: 'pcs' },
    fresh: 'Fresh (cold room)', dry: 'Dry stores', tanks: 'Tanks', foodDays: n => `Food lasts about ${n} days`, noTea: 'Out of tea, morale is dropping',
    waterTank: 'Fresh water', fuelTank: 'Diesel', daysLeft: n => `~${n} days`, coldOff: 'Generator off: the cold room is down and fresh food is spoiling',
    questsTitle: 'Tasks', daily: 'Daily', weekly: 'Weekly', claim: 'Claim', claimed: 'Claimed', weekN: n => `Week ${n}`, resetDaily: 'Resets tomorrow morning', resetWeekly: d => `Resets in ${d} days`,
    quests: {
      d_cards: 'Settle 2 events today', d_job: 'Start a job', d_fish: 'Have Levan go fishing', d_gen: 'End the day with the generator on',
      d_equal: 'Share supper equally', d_rain: 'Collect rainwater', d_engine: 'Go down to the engine room', d_bridge: 'Go up to the bridge', d_mess: 'Drop by the mess',
      w_jobs: 'Finish 6 jobs this week', w_cards: 'Settle 10 events this week', w_gen: 'End 5 days with the generator on', w_fish: 'Fish 3 times', w_equal: 'Share supper equally 5 evenings'
    },
    records: 'Entries', diag: 'Diagnostics', diagEmpty: 'No errors logged', diagClear: 'Clear',
    trust: 'Trust', morale: 'Morale', health: 'Health', leftTag: 'Not aboard',
    holdTitle: 'Stores', cargoLabel: 'Cargo in the hold', crewTitle: 'Crew', aboard: 'aboard',
    logTitle: 'Captain\'s log', logEmpty: 'No decisions yet.', rationLog: 'Evening rations',
    settingsTitle: 'Settings', music: 'Music', ambience: 'Sea and ship sounds', language: 'Language', haptics: 'Haptics', on: 'On', off: 'Off',
    restart: 'Start a new game', restartQ: 'The current game will be deleted. Are you sure?', privacy: 'Privacy and support',
    version: 'Version', night: 'Night', dayTime: 'Day', backToDeck: 'Back to deck',
    jobs: {
      gen: ['Start the generator', 'Rıza goes down to the engine room and starts the generator. Lights come on and the cold room is saved; it burns fuel every day.'],
      fish: ['Go fishing', 'Levan casts a line from the stern rail. Brings back some food. Once a day.'],
      rain: ['Collect rainwater', 'Deniz rigs tarps over the hatch covers and fills the barrels. Brings back some water. Once a day.']
    },
    jobDone: { gen: 'The generator is running, the lights are on.', fish: 'Levan is back with fish.', rain: 'The barrels are full.' },
    duration: 'Time', who: 'Who', start2: 'Start', remainingL: 'Left', close: 'Close',
    rush: ['Rush it', 'Halves the time, risk of injury'], boost: ['Watch an ad', 'Halves the time (test: no ad)'],
    state: { busy: 'Busy with another job', doneToday: 'Done today', unavailable: 'Not needed now', nocrew: 'Not aboard' },
    accident: n => `${n} got hurt while rushing.`,
    endDay: 'End the day', eventsWaiting: n => `${n} events waiting`, ok: 'OK',
    notifTitle: '120 Days at Anchor',
    locs: { deck: 'Deck', bridge: 'Bridge', captain: 'Captain\'s cabin', cabins: 'Cabins', mess: 'Mess', engine: 'Engine', hold: 'Hold' }
  }
};

export function defaultLang() {
  try { return (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en'; } catch (e) { return 'en'; }
}
