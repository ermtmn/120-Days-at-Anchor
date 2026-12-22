// Arayüz metinleri (TR + EN)
export const STR = {
  tr: {
    title: 'Demirde',
    subtitle: 'Hacizli gemide 120 gün. Mürettebatı ayakta tut.',
    captainName: 'Kaptanın adı', gender: 'Cinsiyet', male: 'Erkek', female: 'Kadın',
    flagLabel: 'Bayrak (gemi kaydı)', shipName: 'Geminin adı', shipPh: 'örn. Lodos', start: 'Komutayı al', cont: 'Devam et', newGame: 'Yeni oyun',
    day: 'Gün', of: '/', proto: 'Erken sürüm · 120 gün',
    res: { f: 'Yiyecek', w: 'Su', u: 'Yakıt', c: 'Nakit', h: 'Gövde', m: 'Moral' },
    crew: {
      riza: ['Rıza', 'Başmakinist'], hamdi: ['Hamdi', 'Lostromo'], yasar: ['Yaşar', 'Aşçı'],
      levan: ['Levan', 'Gemici'], deniz: ['Deniz', '2. Zabit']
    },
    speakers: { agent: 'Acente (telsiz)', radio: 'Telsiz', deck: 'Güverte', captain: 'Kaptan kamarası' },
    cargo: { cement: 'çuvallı çimento', corn: 'dökme mısır', scrap: 'hurda demir', rebar: 'inşaat demiri' },
    morning: 'Sabah raporu', anchorage: 'Port Azaleasan demir yeri', toDecisions: 'Güne başla',
    news: {
      first: 'Haciz kararı dün tebliğ edildi. Gemi boş, ambarlar balastta. Armatör telefonlara çıkmıyor, maaşlar dört aydır ödenmedi. Gece jeneratör durdu. Beş adamın gözü sende: onları bu gemide kaptan olarak sen tutacaksın.',
      rain: 'Gökyüzü kurşun rengi, yağmur başlıyor. Ambar kapaklarını kontrol edin, su toplamak için fırsat.',
      cloudy: 'Hava kapalı. Liman grilikler içinde kayboldu, rüzgâr serinledi.',
      calm: 'Deniz çarşaf gibi. Limanda hayat akıyor, sizin için akmıyor.',
      fog: 'Sabah sisi limanı yuttu. Siren sesleri geliyor.',
      gulls: 'Martılar güverteye dadandı. Yaşar onlara kızgın.',
      heat: 'Güneş erken bastırdı. Güverte demiri el yakıyor.',
      silence: 'Telsiz bütün gün sustu. Kimse aramadı. Salonda kimse konuşmuyor.',
      radio: 'Telsizde başka bir geminin kaptanı moral verdi: "Dayanın."'
    },
    leftShip: n => `${n} gece gemiyi terk etti.`,
    agoTxt: n => n <= 0 ? 'Bugün' : n === 1 ? 'Dün' : n < 7 ? `${n} gün önce` : 'Geçen hafta',
    memSay: {
      hurt: (o, a) => `"${a} verdiğin karar beni kırdı kaptan. Unutmadım."`,
      scold: (o, a) => `"${a} bana herkesin önünde bağırdın. Ben köpek değilim."`,
      against: (o, a) => `"${a} ${o} ile kavgamızda beni dinlemedin bile."`,
      passed: (o, a) => `"${a} akşam yemeğinde çalışana öncelik dedin. Benim tabağım yarım kaldı, herkes gördü."`,
      half: () => `"Yarım paylar... Midem kazınıyor kaptan. Daha ne kadar?"`,
      promise: (o, a) => `"${a} bana söz vermiştin. Hâlâ bekliyorum."`,
      friendLeft: o => `"${o} gitti. Gemi bomboş geliyor artık."`,
      helped: (o, a) => `"${a} beni kolladın. Bunu unutmam kaptan."`,
      share: (o, a) => `"${a} kendi payını bana verdin. Hâlâ aklımda."`,
      sided: (o, a) => `"${a} kavgada arkamda durdun. Sağ ol."`,
      listened: (o, a) => `"${a} beni dinledin. İyi geldi, kaptan."`,
      favored: () => `"Akşam payında bizi düşündün, sağ ol. Ama ötekiler surat asıyor."`
    },
    memShort: {
      hurt: 'Bir kararınla kırıldı', scold: 'Azarlandı', against: o => `${o} ile kavgasında karşısında durdun`, passed: 'Akşam payında atlandı',
      half: 'Yarım paya katlandı', promise: 'Ona söz verdin', friendLeft: o => `Dostu ${o} gemiden gitti`, helped: 'Onu kolladın',
      share: 'Payını ona verdin', sided: o => `${o} ile kavgasında yanında durdun`, listened: 'Onu dinledin', favored: 'Akşam payında kayrıldı'
    },
    grumble: n => `${n} kahvaltıda söyleniyor:`,
    relGood: 'Arası iyi', relBad: 'Arası bozuk', memTitle: 'Unutmadıkları', none2: 'kimseyle',
    adTest: 'TEST REKLAMI', adRewarded: 'Ödüllü reklam', adInter: 'Geçiş reklamı', adNone: 'Şu an reklam yok, biraz sonra dene', adSkipped: 'Reklam yarıda kaldı, ödül verilmedi',
    undo: 'Kararı geri al', undone: 'Karar geri alındı', contDay: 'Bir gün geri dön (reklam)', contDone: 'Bu günün sabahına döndün. Bu hak bir kez kullanılır.',
    payTitle: 'Ücretsiz bölüm burada bitiyor', payText: 'Otuz gün dayandınız. Önünüzde kış, açık artırma ve doksan gün daha var. Mürettebatın sana ihtiyacı var.',
    payPts: ['31–120. günler: hikâyenin tamamı ve 8 son', 'Geçiş reklamları kalkar', 'Ödüllü yardımlar reklamsız gelir', 'Tek sefer öde, sonsuza kadar senin'],
    buyFull: p => `Tam Sürüm · ${p}`, buyShort: 'Satın al', restore: 'Satın alımı geri yükle', restoreShort: 'Geri yükle', fakeBuy: p => `Test mağazası: Tam Sürüm ${p} satın alınsın mı?`,
    bought: 'Tam Sürüm açıldı. İyi yolculuklar, kaptan.', buyCancelled: 'Satın alma iptal edildi', buyFailed: 'Satın alma tamamlanamadı', storeNone: 'Mağaza şu an yanıt vermiyor',
    restored: 'Tam Sürüm geri yüklendi', notOwned: 'Bu hesapta satın alınmış Tam Sürüm bulunamadı',
    testUnlock: 'Test: kilidi aç (yalnız TestFlight)', testLabel: 'Test (yalnız TestFlight)', testUnlockB: 'Kilidi aç', testLockB: 'Kilitle',
    fullLabel: 'Tam Sürüm', fullHelp: '31–120. günler, reklamsız', fullOwned: 'Açık. Teşekkürler!', adPriv: 'Reklam izinleri', adPrivNone: 'Bölgende ayrı izin formu gerekmiyor', open: 'Aç',
    boatTitle: 'Erzak teknesi', boatText: r => `Günde bir kez: ${r}`, boatUsed: 'Bugün geldi. Yarın yine çağırabilirsin.', boatAd: 'Reklam izle', boatCall: 'Çağır', boatCame: 'Erzak teknesi yanaştı',
    endShare: (p, k) => `Oyuncuların %${p}'i bu sonla bitirdi: ${k}.`, topTitle: 'En uzun dayanan kaptanlar',
    sleepBtn: 'Sabahı bekle',
    coachSkip: 'Rehberi kapat', coachAgain: 'Rehberi yeniden göster', coachReset: 'Rehber yeni günlerde yeniden gösterilecek',
    coach: {
      look: ['Gemin bu', 'Tek parmakla çevir, iki parmakla yakınlaştır. Geminin her köşesine bakabilirsin.'],
      event: ['Biri seninle konuşmak istiyor', 'Başında <b>!</b> olan kişiye dokun ya da aşağıdaki düğmeye bas.'],
      card: ['Her kararın bir bedeli var', 'Altındaki işaretler kimin etkileneceğini gösterir. Ne seçersen mürettebat hatırlar.'],
      job: ['İşler gerçek zamanlı sürer', 'Kalan süre burada. Uygulamayı kapatsan da iş sürer; bitince bildirim gelir.'],
      endday: ['Olaylar bitti', 'İşler sürse de günü bitirebilirsin. Akşam kumanyayı paylaştıracaksın.'],
      evening: ['Akşam payı', 'Eşit pay herkesi memnun eder ama kiler çabuk biter. Yarım pay stoğu uzatır, morali düşürür.'],
      crew: ['Mürettebatın', 'Herkesin sana güvenini, moralini ve sağlığını burada görürsün. Her biriyle günde bir kez konuş.'],
      crewtab: ['Birine dokun', 'Ne düşündüğünü, neyi unutmadığını, kiminle arasının iyi ya da bozuk olduğunu gör.'],
      hold: ['Kumanya', 'Neyden ne kadar kaldığını ve yiyeceğin kaç gün yeteceğini burada görürsün.'],
      quests: ['Görevler', 'Jurnal\'de günlük ve haftalık görevler var. Ödüller hayatta kalmana yarar: kumanya, mazot, su.'],
      rooms: ['Geminin her yeri', 'Köprüüstü, kaptan kamarası, salon, makine dairesi, ambar. Olay olan bölümde <b>!</b> çıkar.']
    },
    endHardest: 'En zor kararın', endBest: 'Seni onlara en çok bağlayan kararın', stayed: 'Sonuna kadar kaldı', leftOn: d => `${d}. gün gemiden ayrıldı`, leftShort: d => `${d}. gün gitti`,
    statsL: { cards: 'karar', talks: 'birebir konuşma', fish: 'kez balık tutuldu', quests: 'görev', fights: 'kavga', half: 'akşam yarım pay' },
    shareJ: 'Jurnali paylaş', shareFail: 'Paylaşılamadı', captainShort: 'Kaptan',
    shareText: (ship, d, title) => `${ship} demirde ${d} gün dayandı: "${title}". #120DaysAtAnchor #Demirde`,
    creditsT: 'Emeği geçenler',
    credits: 'Olta takımı ve kova: "Fishing Supplies Set", FrodoUndead (Sketchfab), CC BY 4.0 · Bayraklar: flag-icons (MIT) · Karakterler: MakeHuman (CC0), hareketler: Adobe Mixamo · Dokular: Poly Haven (CC0) · 3D: three.js (MIT)',
    changes: 'Dünden bugüne',
    eveningTitle: 'Akşam payı', eveningText: 'Kumanyayı nasıl paylaştıracaksın?',
    equal: ['Eşit pay', 'Herkese aynı'], half: ['Yarım pay', 'Stok uzar, moral ve sağlık düşer'],
    workers: ['Çalışana öncelik', 'Hamdi ve Levan memnun, Yaşar ve Deniz değil'],
    swipeHint: 'Kartı sağa veya sola kaydır',
    end: {
      home: ['Hepimiz eve', '120. gün. Yeni bekçi ekip gemiye çıktı. Beşi de yanındaydı; sana güvenerek, birbirine tutunarak iskeleden indiler. Kimse kimseyi geride bırakmadı.'],
      paid: ['Maaşlar ödendi', 'Gemi açık artırmada satıldı, alacaklar ödendi. Herkes sona kadar kalmadı; ama kalanlar paralarını alıp eve döndü.'],
      survived: ['120 gün', 'Süre doldu, yeni bekçiler geldi. Dayandınız. Ama aranızda kırgınlıklar kaldı ve paranızın akıbeti hâlâ belirsiz.'],
      storm: ['Fırtına', 'Lodos demiri tarattı, gemi kayalığa oturdu. Sahil güvenlik herkesi kurtardı; gemi kurtarılamadı.'],
      lifeboat: ['Filikayla kaçış', 'Sabaha karşı filikayı indirdiniz ve sahile çıktınız. Gemi demirde, ışıksız kaldı. Bir daha denize çıkabilecek misin?'],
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
      d_equal: 'Akşam yemeğini eşit paylaştır', d_rain: 'Yağmur suyu topla', d_engine: 'Makine dairesine in', d_bridge: 'Köprüüstüne çık', d_mess: 'Salona uğra', d_talk: 'İki kişiyle birebir konuş', d_clean: 'Ambarı temizlet',
      w_jobs: 'Bu hafta 6 iş tamamla', w_cards: 'Bu hafta 10 olayı karara bağla', w_gen: '5 günü jeneratör açık bitir', w_fish: '3 kez balık tut', w_equal: '5 akşam eşit pay dağıt', w_talk: 'Bu hafta 12 birebir konuşma yap'
    },
    loading: 'Gemi hazırlanıyor…', records: 'Kayıtlar', gfx: 'Grafik', gfxOpt: { high: 'Yüksek', mid: 'Orta', low: 'Basit' }, gfxHelp: 'Telefon ısınırsa ya da yavaşlarsa Orta/Basit.', diag: 'Tanılama',
    crewHint: 'Bir kişiye dokun: ne düşündüğünü gör, onunla konuş. Her biriyle günde bir kez konuşabilirsin.',
    talkBtn: 'Konuş', talkDone: 'Bugün konuştunuz', talkNight: 'Herkes uyuyor', talkTitle: n => `${n} ile konuş`,
    whereL: 'Şu an', doingL: 'Yaptığı iş', moodL: 'Ruh hâli', needL: 'İhtiyacı',
    statHelp: { trust: 'Sana güveni. Çok düşerse gemiyi terk eder.', morale: 'Moral. Düşükse güveni de erir.', health: 'Sağlık. Sıfıra inerse tahliye gerekir.' },
    moods: { hopeful: 'Umutlu', tired: 'Yorgun ama dayanıyor', tense: 'Gergin', angry: 'Öfkeli', sick: 'Hasta' },
    needs: { health: 'Dinlenmeli, iyi beslenmeli', trust: 'Senden bir işaret bekliyor', morale: 'Moral bulmalı', none: 'Şimdilik iyi' },
    topics: {
      ask: ['Nasılsın?', 'Halini hatırını sor'],
      family: ['Aileni anlat', 'Geçmişini, sevdiklerini sor'],
      promise: ['Söz veriyorum', '"Maaşlar ödenecek, buradan çıkacağız"'],
      share: ['Benim payımı al', 'Kendi yemeğinden ver'],
      scold: ['Kız ve emir ver', '"Kendine gel, işinin başına!" (güveni yüksekse toparlanır, düşükse kırılır)']
    },
    bios: {
      riza: '28 yıldır makinede. Gemiyi kendi evi gibi bilir. İzmir\'de bir kızı var, üniversiteye gidiyor.',
      hamdi: 'Lostromo. Güvertenin düzeni ondan sorulur. Sert görünür ama mürettebatı bir arada tutan odur.',
      yasar: 'Aşçı. Az malzemeyle mucize yaratır. Gemide en uzun süredir o var, herkesin derdini dinler.',
      levan: 'Gürcü gemici. Batum\'da annesine para gönderiyor. Az konuşur, çok çalışır; iyi balık tutar.',
      deniz: '2. Zabit. Seyir ve haberleşme ondan sorulur; telsizi ve telefonu elinden düşmez, dışarıya haber ulaştırmaya çalışır. Zabit olarak ilk gemisi.'
    },
    replies: {
      riza: {
        ask: ['"Dizlerim ağrıyor ama motor çalıştıkça ben de çalışırım, kaptan."', '"Nasıl olayım? Makineyi değil, bizi unuttular."'],
        family: ['"Kızım dün mesaj attı, vizeleri bitmiş. Babası bir gemide hapis, ona söyleyemedim."', '"Ailem beni ilgilendirir, kaptan."'],
        promise: ['"Senin sözüne güvenirim. Ama acele et."', '"Bu sözü üçüncü kez duyuyorum."'],
        share: ['"Sen de aç kalma... Sağ ol kaptan."', '"Sağ ol."'],
        scold: ['"Haklısın kaptan. Kendime geleceğim."', '"Bana bağırma. Bu makineyi senden önce ben tanıyordum."']
      },
      hamdi: {
        ask: ['"Güverte tamam, çocuklar tamam. Sen kendine bak."', '"Bu iş böyle gitmez kaptan, çocuklar kaynıyor."'],
        family: ['"Rize\'de üç çocuğum var. Büyük oğlan da denizci olacakmış, inadına."', '"Lafı dolandırma kaptan, ne diyeceksen de."'],
        promise: ['"Tamam. Ama çocuklara ben söyleyeceğim, sen değil."', '"Söz söz... Karnımız sözle doymuyor."'],
        share: ['"Bunu unutmam kaptan."', '"Peki."'],
        scold: ['"Emredersin. Ben de çocuklara sıkı davranırım."', '"Bağırarak adam çalıştıramazsın kaptan. Göreceksin."']
      },
      yasar: {
        ask: ['"Çay demledim, iç bir bardak. Gerisini Allah kerim."', '"Kiler boşalıyor kaptan, ben ne pişireyim?"'],
        family: ['"Hanım rahmetli oldu iki sene önce. Bu gemi benim evim artık."', '"Eski hikâyeler... başka zaman."'],
        promise: ['"İnşallah evlat, inşallah."', '"Ben bu lafları çok gemide duydum."'],
        share: ['"Sen yemezsen olmaz ama... peki, bir kaşık alayım."', '"Kendine ayır, kaptan."'],
        scold: ['"Peki evlat, peki. Sen bilirsin."', '"Ben senin babanın yaşındayım..." Mutfağa çekildi.']
      },
      levan: {
        ask: ['"İyi, kaptan. Balık iyi bugün, belki."', '"Para yok, ev yok. Ben nasıl iyi olayım?"'],
        family: ['"Annem Batum\'da. Her ay para bekler. Bu ay... bilmiyor."', '"Benim işim, kaptan."'],
        promise: ['"Peki. Ben bekliyorum."', '"Sen hep böyle diyorsun."'],
        share: ['"Teşekkür. Gürcüce: madloba."', '"Tamam."'],
        scold: ['"Tamam kaptan. İş yapacağım."', 'Levan bir şey demeden döndü ve kamarasına gitti.']
      },
      deniz: {
        ask: ['"İyiyim kaptan! Paylaşım yine çok okundu, biri yardım edecek bence."', '"Annemler beni dönmem için ikna etmeye çalışıyor..."'],
        family: ['"Babam da kaptandı. İlk zabitlik kontratımı bu gemiye o ayarladı. Şimdi çok pişman."', '"Pek konuşmak istemiyorum, kusura bakmayın."'],
        promise: ['"Size inanıyorum kaptan, gerçekten."', '"Hep aynı şeyi söylüyorsunuz ama hiçbir şey değişmiyor."'],
        share: ['"Olmaz kaptan... ama çok açım, sağ olun."', '"Teşekkürler."'],
        scold: ['"Haklısınız kaptan, toparlanacağım."', '"Ben de insanım kaptan!" Gözleri doldu.']
      }
    }, diagEmpty: 'Hata kaydı yok', diagClear: 'Temizle',
    trust: 'Güven', morale: 'Moral', health: 'Sağlık', leftTag: 'Gemide değil',
    holdTitle: 'Kumanya', holdEmpty: 'Boş (balastta)', rewardL: 'Ödül', cargoLabel: 'Ambar', crewTitle: 'Mürettebat', aboard: 'gemide',
    logTitle: 'Kaptanın jurnali', logEmpty: 'Henüz bir karar yok.', rationLog: 'Akşam payı',
    settingsTitle: 'Ayarlar', music: 'Müzik', ambience: 'Deniz ve gemi sesleri', language: 'Dil', haptics: 'Titreşim', on: 'Açık', off: 'Kapalı',
    restart: 'Yeni oyuna başla', restartQ: 'Mevcut oyun silinecek. Emin misin?', privacy: 'Gizlilik ve destek',
    version: 'Sürüm', night: 'Gece', dayTime: 'Gündüz', backToDeck: 'Güverteye dön',
    jobs: {
      gen: ['Jeneratörü çalıştır', 'Rıza makine dairesine iner ve jeneratörü çalıştırır. Işıklar yanar, soğuk oda korunur; her gün yakıt harcar.'],
      fish: ['Balık tut', 'Levan kıç küpeştesinden olta atar. Biraz yiyecek getirir. Günde bir kez.'],
      clean: ['Ambarı temizle', 'Hamdi boş ambara iner; pası ve çamuru kazır. Boş kalan adamlar meşgul olur, moral biraz düzelir. Günde bir kez.'],
      rain: ['Yağmur suyu topla', 'Deniz ambar kapaklarına branda gerer, varilleri doldurur. Biraz su getirir. Günde bir kez.']
    },
    jobDone: { clean: 'Ambar temizlendi. Herkes biraz daha iyi.', gen: 'Jeneratör çalıştı, ışıklar yandı.', fish: 'Levan balıkla döndü.', rain: 'Variller doldu.' },
    duration: 'Süre', who: 'Kim', start2: 'Başlat', remainingL: 'Kalan', close: 'Kapat',
    rush: ['Acele ettir', 'Süre yarıya iner, kaza riski var'], boost: ['Reklam izle', 'Süre risksiz yarıya iner'],
    state: { busy: 'Şu an başka bir işte', doneToday: 'Bugün yapıldı', unavailable: 'Şu an gerekmiyor', nocrew: 'Gemide değil' },
    accident: n => `${n} acele ederken yaralandı.`,
    endDay: 'Günü bitir', eventsWaiting: n => `${n} olay bekliyor`, ok: 'Tamam',
    notifTitle: '120 Days at Anchor',
    locs: { deck: 'Güverte', bridge: 'Köprüüstü', captain: 'Kaptan kamarası', cabins: 'Kamaralar', mess: 'Salon', engine: 'Makine', hold: 'Ambar' }
  },
  en: {
    title: '120 Days at Anchor',
    subtitle: '120 days on an arrested ship. Keep your crew together.',
    captainName: 'Captain\'s name', gender: 'Gender', male: 'Male', female: 'Female',
    flagLabel: 'Flag (ship registry)', shipName: 'Ship\'s name', shipPh: 'e.g. Lodos', start: 'Take command', cont: 'Continue', newGame: 'New game',
    day: 'Day', of: '/', proto: 'Early build · 120 days',
    res: { f: 'Food', w: 'Water', u: 'Fuel', c: 'Cash', h: 'Hull', m: 'Morale' },
    crew: {
      riza: ['Rıza', 'Chief engineer'], hamdi: ['Hamdi', 'Bosun'], yasar: ['Yaşar', 'Cook'],
      levan: ['Levan', 'Deckhand'], deniz: ['Deniz', '2nd Officer']
    },
    speakers: { agent: 'Agent (radio)', radio: 'Radio', deck: 'On deck', captain: 'Captain\'s cabin' },
    cargo: { cement: 'bagged cement', corn: 'bulk corn', scrap: 'scrap iron', rebar: 'rebar' },
    morning: 'Morning report', anchorage: 'Port Azaleasan anchorage', toDecisions: 'Start the day',
    news: {
      first: 'The arrest order was served yesterday. The ship is empty, holds in ballast. The owner is not answering the phone and wages are four months late. The generator died overnight. Five men are looking at you: as their captain, you have to hold them together.',
      rain: 'A leaden sky and the rain is coming. Check the hatch covers — a chance to catch water.',
      cloudy: 'Overcast. The port is lost in grey and the wind has turned cool.',
      calm: 'The sea is flat calm. Life goes on in the port, just not for you.',
      fog: 'Morning fog swallowed the port. Horns sound in the grey.',
      gulls: 'Gulls have taken over the deck. Yaşar is furious with them.',
      heat: 'The sun is up early. The deck plates burn to the touch.',
      silence: 'The radio stayed silent all day. Nobody called. Nobody talks in the mess.',
      radio: 'Another ship\'s captain on the radio: "Hang in there."'
    },
    leftShip: n => `${n} left the ship overnight.`,
    agoTxt: n => n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? `${n} days ago` : 'Last week',
    memSay: {
      hurt: (o, a) => `"${a} your decision hurt me, captain. I haven't forgotten."`,
      scold: (o, a) => `"${a} you shouted at me in front of everyone. I am not a dog."`,
      against: (o, a) => `"${a} in my fight with ${o} you didn't even hear me out."`,
      passed: (o, a) => `"${a} at supper you said workers first. My plate stayed half empty and everyone saw."`,
      half: () => `"Half rations... my stomach is scraping, captain. How much longer?"`,
      promise: (o, a) => `"${a} you made me a promise. I am still waiting."`,
      friendLeft: o => `"${o} is gone. The ship feels empty now."`,
      helped: (o, a) => `"${a} you looked out for me. I won't forget it, captain."`,
      share: (o, a) => `"${a} you gave me your own share. I still think about it."`,
      sided: (o, a) => `"${a} you stood behind me in the fight. Thank you."`,
      listened: (o, a) => `"${a} you listened to me. It helped, captain."`,
      favored: () => `"You thought of us at supper, thanks. But the others are sulking."`
    },
    memShort: {
      hurt: 'Hurt by one of your decisions', scold: 'Scolded', against: o => `You went against him in his fight with ${o}`, passed: 'Passed over at supper',
      half: 'Put up with half rations', promise: 'You made him a promise', friendLeft: o => `His friend ${o} left the ship`, helped: 'You looked out for him',
      share: 'You gave him your share', sided: o => `You backed him in his fight with ${o}`, listened: 'You listened to him', favored: 'Favoured at supper'
    },
    grumble: n => `${n} grumbles at breakfast:`,
    relGood: 'Gets on with', relBad: 'At odds with', memTitle: 'What he remembers', none2: 'nobody',
    adTest: 'TEST AD', adRewarded: 'Rewarded ad', adInter: 'Interstitial ad', adNone: 'No ad right now, try again shortly', adSkipped: 'The ad was cut short, no reward',
    undo: 'Undo decision', undone: 'Decision undone', contDay: 'Go back one day (ad)', contDone: 'You are back at this morning. This can be used once.',
    payTitle: 'The free part ends here', payText: 'You held out for thirty days. Ahead lie winter, the auction and ninety more days. Your crew needs you.',
    payPts: ['Days 31–120: the whole story and 8 endings', 'No interstitial ads', 'Rewarded help without ads', 'Pay once, yours forever'],
    buyFull: p => `Full Version · ${p}`, buyShort: 'Buy', restore: 'Restore purchase', restoreShort: 'Restore', fakeBuy: p => `Test store: buy the Full Version for ${p}?`,
    bought: 'Full Version unlocked. Fair winds, captain.', buyCancelled: 'Purchase cancelled', buyFailed: 'Purchase could not be completed', storeNone: 'The store is not responding right now',
    restored: 'Full Version restored', notOwned: 'No Full Version purchase found on this account',
    testUnlock: 'Test: unlock (TestFlight only)', testLabel: 'Test (TestFlight only)', testUnlockB: 'Unlock', testLockB: 'Lock',
    fullLabel: 'Full Version', fullHelp: 'Days 31–120, no ads', fullOwned: 'Unlocked. Thank you!', adPriv: 'Ad privacy', adPrivNone: 'No separate consent form is needed in your region', open: 'Open',
    boatTitle: 'Supply boat', boatText: r => `Once a day: ${r}`, boatUsed: 'It came today. You can call it again tomorrow.', boatAd: 'Watch an ad', boatCall: 'Call', boatCame: 'The supply boat is alongside',
    endShare: (p, k) => `${p}% of players ended like this: ${k}.`, topTitle: 'Longest-serving captains',
    sleepBtn: 'Wait for morning',
    coachSkip: 'Turn off guide', coachAgain: 'Show the guide again', coachReset: 'The guide will show again',
    coach: {
      look: ['This is your ship', 'Drag with one finger to turn, pinch to zoom. You can look at every corner of her.'],
      event: ['Someone wants to talk to you', 'Tap the person with a <b>!</b> above their head, or the button below.'],
      card: ['Every decision has a cost', 'The marks below show who will be affected. Whatever you choose, the crew will remember.'],
      job: ['Jobs run in real time', 'Time left is shown here. The job goes on even if you close the app; you\'ll get a notification.'],
      endday: ['No more events', 'You can end the day even while jobs are running. In the evening you will share out the food.'],
      evening: ['Evening rations', 'Equal shares keep everyone happy but empty the pantry fast. Half rations stretch the food and sink morale.'],
      crew: ['Your crew', 'See everyone\'s trust, morale and health here. Talk to each of them once a day.'],
      crewtab: ['Tap someone', 'See what they think, what they remember, who they get on with and who they don\'t.'],
      hold: ['Pantry', 'See what is left and how many days the food will last.'],
      quests: ['Tasks', 'The log has daily and weekly tasks. Rewards help you survive: food, diesel, water.'],
      rooms: ['Every part of the ship', 'Bridge, captain\'s cabin, mess, engine room, hold. A <b>!</b> marks where something is happening.']
    },
    endHardest: 'Your hardest decision', endBest: 'The decision that bound them to you', stayed: 'Stayed to the end', leftOn: d => `Left the ship on day ${d}`, leftShort: d => `left day ${d}`,
    statsL: { cards: 'decisions', talks: 'one-to-one talks', fish: 'fishing trips', quests: 'tasks', fights: 'fights', half: 'half-ration nights' },
    shareJ: 'Share the log', shareFail: 'Could not share', captainShort: 'Captain',
    shareText: (ship, d, title) => `${ship} held out ${d} days at anchor: "${title}". #120DaysAtAnchor`,
    creditsT: 'Credits',
    credits: 'Fishing tackle and bucket: "Fishing Supplies Set", FrodoUndead (Sketchfab), CC BY 4.0 · Flags: flag-icons (MIT) · Characters: MakeHuman (CC0), motion: Adobe Mixamo · Textures: Poly Haven (CC0) · 3D: three.js (MIT)',
    changes: 'Since yesterday',
    eveningTitle: 'Evening rations', eveningText: 'How will you share out the food?',
    equal: ['Equal shares', 'Everyone the same'], half: ['Half rations', 'Stores last, morale and health drop'],
    workers: ['Workers first', 'Hamdi and Levan pleased, Yaşar and Deniz not'],
    swipeHint: 'Swipe the card left or right',
    end: {
      home: ['All of us home', 'Day 120. The new watch crew comes aboard. All five were with you; trusting you and holding on to each other, they went down the ladder. Nobody was left behind.'],
      paid: ['Wages paid', 'The ship was sold at auction and the wages paid. Not everyone stayed to the end, but those who did were paid and went home.'],
      survived: ['120 days', 'Time is up and the new watch has come. You held on. But grudges remain between you, and what becomes of your money is still unclear.'],
      storm: ['The storm', 'The gale dragged the anchor and the ship went onto the rocks. The coast guard saved everyone; the ship could not be saved.'],
      lifeboat: ['Escape by lifeboat', 'Before dawn you lowered the lifeboat and went ashore. The ship stayed at anchor, dark. Will you ever go to sea again?'],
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
      d_equal: 'Share supper equally', d_rain: 'Collect rainwater', d_engine: 'Go down to the engine room', d_bridge: 'Go up to the bridge', d_mess: 'Drop by the mess', d_talk: 'Talk one-on-one with two crew members', d_clean: 'Have the hold cleaned',
      w_jobs: 'Finish 6 jobs this week', w_cards: 'Settle 10 events this week', w_gen: 'End 5 days with the generator on', w_fish: 'Fish 3 times', w_equal: 'Share supper equally 5 evenings', w_talk: 'Have 12 one-on-one talks this week'
    },
    loading: 'Preparing the ship…', records: 'Entries', gfx: 'Graphics', gfxOpt: { high: 'High', mid: 'Medium', low: 'Basic' }, gfxHelp: 'If the phone heats up or slows down, use Medium/Basic.', diag: 'Diagnostics',
    crewHint: 'Tap someone to see what they think and talk to them. You can talk to each of them once a day.',
    talkBtn: 'Talk', talkDone: 'Already talked today', talkNight: 'Everyone is asleep', talkTitle: n => `Talk to ${n}`,
    whereL: 'Now', doingL: 'Working on', moodL: 'Mood', needL: 'Needs',
    statHelp: { trust: 'Trust in you. If it drops too far, they leave the ship.', morale: 'Morale. When low, trust erodes too.', health: 'Health. At zero, an evacuation is needed.' },
    moods: { hopeful: 'Hopeful', tired: 'Tired but holding on', tense: 'Tense', angry: 'Angry', sick: 'Sick' },
    needs: { health: 'Needs rest and a proper meal', trust: 'Waiting for a sign from you', morale: 'Needs something to lift him', none: 'Fine for now' },
    topics: {
      ask: ['How are you?', 'Ask how he is doing'],
      family: ['Tell me about your family', 'Ask about his past and loved ones'],
      promise: ['I promise', '"The wages will be paid, we will get out of here"'],
      share: ['Take my share', 'Give him some of your own food'],
      scold: ['Get angry, give orders', '"Pull yourself together, back to work!" (high trust: he shapes up; low: he breaks)']
    },
    bios: {
      riza: '28 years in engine rooms. Knows the ship like his own home. His daughter studies at university in İzmir.',
      hamdi: 'The bosun. Order on deck is his business. Looks hard, but he is the one holding the crew together.',
      yasar: 'The cook. Works miracles with little. He has been aboard the longest and listens to everyone.',
      levan: 'Georgian seaman. Sends money to his mother in Batumi. Says little, works hard, catches fish well.',
      deniz: 'Second officer. In charge of navigation and communications; never far from the radio and his phone, trying to get word out. His first ship as an officer.'
    },
    replies: {
      riza: {
        ask: ['"My knees ache, but as long as the engine runs, so do I, captain."', '"How should I be? They forgot us, not the engine."'],
        family: ['"My daughter texted yesterday. Her exams are over. I could not tell her that her father is stuck on a ship."', '"My family is my business, captain."'],
        promise: ['"I trust your word. But hurry."', '"Third time I am hearing this promise."'],
        share: ['"Do not starve yourself... Thank you, captain."', '"Thanks."'],
        scold: ['"You are right, captain. I will pull myself together."', '"Don\'t shout at me. I knew this engine before you did."']
      },
      hamdi: {
        ask: ['"Deck is fine, the lads are fine. Look after yourself."', '"This cannot go on, captain. The lads are boiling."'],
        family: ['"Three kids back in Rize. The eldest wants to be a seaman too, just to spite me."', '"Get to the point, captain."'],
        promise: ['"Fine. But I will tell the lads, not you."', '"Promises, promises. They do not fill a stomach."'],
        share: ['"I will not forget this, captain."', '"Right."'],
        scold: ['"Aye. I will be tough on the lads too."', '"You can\'t make men work by shouting, captain. You\'ll see."']
      },
      yasar: {
        ask: ['"I brewed tea, have a glass. The rest is up to God."', '"The pantry is emptying, captain. What am I supposed to cook?"'],
        family: ['"My wife passed two years ago. This ship is my home now."', '"Old stories... another time."'],
        promise: ['"God willing, son, God willing."', '"I have heard those words on many ships."'],
        share: ['"You need to eat too... well, just a spoonful."', '"Keep it for yourself, captain."'],
        scold: ['"All right son, all right. As you say."', '"I am old enough to be your father..." He went back to the galley.']
      },
      levan: {
        ask: ['"Good, captain. Fish is good today, maybe."', '"No money, no home. How I am good?"'],
        family: ['"My mother is in Batumi. She waits for money every month. This month... she does not know."', '"My business, captain."'],
        promise: ['"Okay. I am waiting."', '"You always say this."'],
        share: ['"Thank you. In Georgian: madloba."', '"Okay."'],
        scold: ['"Okay captain. I will work."', 'Levan turned without a word and went to his cabin.']
      },
      deniz: {
        ask: ['"I am good, captain! The post got lots of views again, someone will help, I think."', '"My parents keep trying to convince me to come home..."'],
        family: ['"My father was a captain too. He arranged my first officer contract on this ship. Now he really regrets it."', '"I would rather not talk about it, sorry."'],
        promise: ['"I believe you, captain, I really do."', '"You keep saying the same thing, but nothing changes."'],
        share: ['"I cannot, captain... but I am starving, thank you."', '"Thanks."'],
        scold: ['"You are right, captain, I will get it together."', '"I am human too, captain!" His eyes filled with tears.']
      }
    }, diagEmpty: 'No errors logged', diagClear: 'Clear',
    trust: 'Trust', morale: 'Morale', health: 'Health', leftTag: 'Not aboard',
    holdTitle: 'Stores', holdEmpty: 'Empty (in ballast)', rewardL: 'Reward', cargoLabel: 'Hold', crewTitle: 'Crew', aboard: 'aboard',
    logTitle: 'Captain\'s log', logEmpty: 'No decisions yet.', rationLog: 'Evening rations',
    settingsTitle: 'Settings', music: 'Music', ambience: 'Sea and ship sounds', language: 'Language', haptics: 'Haptics', on: 'On', off: 'Off',
    restart: 'Start a new game', restartQ: 'The current game will be deleted. Are you sure?', privacy: 'Privacy and support',
    version: 'Version', night: 'Night', dayTime: 'Day', backToDeck: 'Back to deck',
    jobs: {
      gen: ['Start the generator', 'Rıza goes down to the engine room and starts the generator. Lights come on and the cold room is saved; it burns fuel every day.'],
      fish: ['Go fishing', 'Levan casts a line from the stern rail. Brings back some food. Once a day.'],
      clean: ['Clean the hold', 'Hamdi goes down into the empty hold to scrape rust and mud. Idle men get busy and morale picks up a little. Once a day.'],
      rain: ['Collect rainwater', 'Deniz rigs tarps over the hatch covers and fills the barrels. Brings back some water. Once a day.']
    },
    jobDone: { clean: 'The hold is clean. Everyone feels a little better.', gen: 'The generator is running, the lights are on.', fish: 'Levan is back with fish.', rain: 'The barrels are full.' },
    duration: 'Time', who: 'Who', start2: 'Start', remainingL: 'Left', close: 'Close',
    rush: ['Rush it', 'Halves the time, risk of injury'], boost: ['Watch an ad', 'Halves the time, no risk'],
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
