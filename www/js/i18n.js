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
    tabs: { deck: 'Güverte', crew: 'Mürettebat', hold: 'Ambar', log: 'Jurnal', settings: 'Ayarlar' },
    trust: 'Güven', morale: 'Moral', health: 'Sağlık', leftTag: 'Gemide değil',
    holdTitle: 'Ambar ve kiler', cargoLabel: 'Ambardaki yük', crewTitle: 'Mürettebat', aboard: 'gemide',
    logTitle: 'Kaptanın jurnali', logEmpty: 'Henüz bir karar yok.', rationLog: 'Akşam payı',
    settingsTitle: 'Ayarlar', language: 'Dil', haptics: 'Titreşim', on: 'Açık', off: 'Kapalı',
    restart: 'Yeni oyuna başla', restartQ: 'Mevcut oyun silinecek. Emin misin?', privacy: 'Gizlilik ve destek',
    version: 'Sürüm', night: 'Gece', dayTime: 'Gündüz', backToDeck: 'Güverteye dön'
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
    tabs: { deck: 'Deck', crew: 'Crew', hold: 'Hold', log: 'Log', settings: 'Settings' },
    trust: 'Trust', morale: 'Morale', health: 'Health', leftTag: 'Not aboard',
    holdTitle: 'Hold and stores', cargoLabel: 'Cargo in the hold', crewTitle: 'Crew', aboard: 'aboard',
    logTitle: 'Captain\'s log', logEmpty: 'No decisions yet.', rationLog: 'Evening rations',
    settingsTitle: 'Settings', language: 'Language', haptics: 'Haptics', on: 'On', off: 'Off',
    restart: 'Start a new game', restartQ: 'The current game will be deleted. Are you sure?', privacy: 'Privacy and support',
    version: 'Version', night: 'Night', dayTime: 'Day', backToDeck: 'Back to deck'
  }
};

export function defaultLang() {
  try { return (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en'; } catch (e) { return 'en'; }
}
