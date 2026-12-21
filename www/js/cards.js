// 120 Days at Anchor — Faz 1 kart verisi (TR + EN)
// fx anahtarları: f=yiyecek, w=su, u=yakıt, c=nakit, h=gövde, m=herkesin morali
// t={kişi:değer | all:değer} güven, mo={...} moral, hp={...} sağlık
// set="bayrak" , chain={id, in:gün}, gen='on'|'off' jeneratör, job='id' gerçek zamanlı işi başlatır
// Metinlerde {captain}, {ship}, {cargo} yer tutucuları kullanılabilir.

export const CARDS = [
  // ---------- GÜNDÜZ KARTLARI ----------
  // ---------- PSİKOLOJİ: haciz altında bekleyen insanlar ----------
  {
    id: 'd_idle', speaker: 'hamdi', minDay: 2, repeat: true,
    text: {
      tr: 'Kaptan, Levan\'la Deniz yine kamarada yatıyor. Boş kalan adam kafayı yer. Ambar pislik içinde.',
      en: 'Captain, Levan and Deniz are lying in their bunks again. An idle man goes mad. The hold is filthy.'
    },
    left: { label: { tr: 'Kız ve emir ver: ambar temizlenecek', en: 'Get angry, give the order: clean the hold' }, fx: { job: 'clean', t: { levan: -3, deniz: -3, hamdi: 4 }, mo: { levan: -2, deniz: -2 }, set: 'discipline' } },
    right: { label: { tr: 'Bırak, bugün dinlensinler', en: 'Let them rest today' }, fx: { mo: { levan: 4, deniz: 4 }, t: { hamdi: -4 } } }
  },
  {
    id: 'd_homesick', speaker: 'levan', minDay: 3,
    text: {
      tr: 'Levan küpeşteye yaslanmış, sessizce ağlıyor. "Annem hastaymış kaptan. Ben burada ne yapıyorum?"',
      en: 'Levan leans on the rail, crying quietly. "My mother is sick, captain. What am I doing here?"'
    },
    left: { label: { tr: 'Yanına otur, dinle', en: 'Sit with him, listen' }, fx: { t: { levan: 8 }, mo: { levan: 6 } } },
    right: { label: { tr: '"Toparlan, hepimiz aynı gemideyiz"', en: '"Pull yourself together, we are all in this"' }, fx: { t: { levan: -6 }, mo: { levan: -4 }, m: 1 } }
  },
  {
    id: 'd_rumor', speaker: 'yasar', minDay: 3,
    text: {
      tr: 'Salonda bir dedikodu dolaşıyor: armatör gemiyi gözden çıkarmış, kimse bizi kurtarmaya gelmeyecekmiş.',
      en: 'A rumour is going round the mess: the owner has written the ship off and nobody is coming for us.'
    },
    left: { label: { tr: 'Herkesi topla, bildiğin her şeyi anlat', en: 'Gather everyone, tell them all you know' }, fx: { t: { all: 5 }, m: -3 } },
    right: { label: { tr: '"Saçma, acente her şeyi hallediyor"', en: '"Nonsense, the agent is handling it"' }, fx: { m: 4, chain: { id: 'c_rumor_true', in: 3 } } }
  },
  {
    id: 'd_insomnia', speaker: 'riza', minDay: 3,
    text: {
      tr: 'Rıza üç gecedir uyumuyor. Makine dairesinde bir şişe buldun. "Başka türlü uyuyamıyorum kaptan."',
      en: 'Rıza has not slept for three nights. You found a bottle in the engine room. "It is the only way I can sleep, captain."'
    },
    left: { label: { tr: 'Şişeyi al, nöbetini hafiflet', en: 'Take the bottle, lighten his watch' }, fx: { t: { riza: -4 }, hp: { riza: 6 }, mo: { riza: -2 } } },
    right: { label: { tr: 'Görmezden gel', en: 'Look the other way' }, fx: { t: { riza: 4 }, hp: { riza: -6 }, chain: { id: 'c_drunk', in: 2 } } }
  },
  {
    id: 'd_silent', speaker: 'deniz', minDay: 4,
    text: {
      tr: 'Deniz iki gündür kimseyle konuşmuyor. Köprüüstünde ufka bakıp duruyor.',
      en: 'Deniz has not spoken to anyone for two days. He just stares at the horizon from the bridge.'
    },
    left: { label: { tr: 'Ona sorumluluk ver: seyir defterini o tutsun', en: 'Give him responsibility: he keeps the log' }, fx: { t: { deniz: 6 }, mo: { deniz: 8 } } },
    right: { label: { tr: 'Kendi hâline bırak', en: 'Leave him be' }, fx: { mo: { deniz: -6 } } }
  },
  {
    id: 'd_call_home', speaker: 'hamdi', minDay: 3,
    text: {
      tr: 'Bugün Hamdi\'nin kızının doğum günü. Uydu telefonuyla bir dakika aramak istiyor. Kontör pahalı.',
      en: 'It is Hamdi\'s daughter\'s birthday. He wants one minute on the satellite phone. Airtime is expensive.'
    },
    left: { label: { tr: 'Aratsın', en: 'Let him call' }, fx: { c: -6, mo: { hamdi: 10 }, t: { hamdi: 5 } } },
    right: { label: { tr: 'Paramız yok, olmaz', en: 'We cannot afford it' }, fx: { mo: { hamdi: -6 }, t: { hamdi: -3 } } }
  },
  {
    id: 'n_panic', speaker: 'deck', night: true, minDay: 3,
    text: {
      tr: 'Gece yarısı Deniz bağırarak uyandı: "Gemi batıyor!" Herkes güverteye fırladı. Kâbus görmüş.',
      en: 'At midnight Deniz woke up shouting: "We are sinking!" Everyone rushed on deck. A nightmare.'
    },
    left: { label: { tr: 'Herkese çay koy, birlikte otur', en: 'Make tea for all, sit together' }, fx: { m: 3, mo: { deniz: 5 }, f: -1 } },
    right: { label: { tr: 'Herkes yatağına', en: 'Everyone back to bed' }, fx: { mo: { deniz: -4 }, m: -1 } }
  },
  {
    id: 'd_rations', speaker: 'yasar', minDay: 1, maxDay: 3,
    text: {
      tr: 'Kaptan, kumanyayı saydım. Sandığımızdan az. İdareli gitmezsek iki haftayı zor çıkarırız.',
      en: 'Captain, I counted the stores. Less than we thought. Without rationing we will barely last two weeks.'
    },
    left: { label: { tr: 'Tayın listesi yap', en: 'Draw up a ration list' }, fx: { f: 6, mo: { yasar: -5 }, set: 'rationList' } },
    right: { label: { tr: 'Haciz yakında kalkar', en: 'The arrest will lift soon' }, fx: { m: 4, t: { yasar: -4 } } }
  },
  {
    id: 'd_duty', speaker: 'hamdi', minDay: 1,
    text: {
      tr: 'Millet boş oturunca kafayı yer. Herkese iş listesi çıkarayım mı?',
      en: 'Idle men go mad. Shall I draw up a duty roster for everyone?'
    },
    left: { label: { tr: 'Sen çıkar, Hamdi', en: 'Go ahead, Hamdi' }, fx: { t: { hamdi: 8 }, mo: { deniz: -4, levan: -3 }, set: 'hamdiDuty' } },
    right: { label: { tr: 'Listeyi ben yaparım', en: 'I will make the roster' }, fx: { t: { hamdi: -6 }, m: 2 } }
  },
  {
    id: 'd_gen_night', speaker: 'riza', minDay: 1, gen: 'on',
    text: {
      tr: 'Jeneratörü gece kapatırsak yakıt iki kat dayanır. Ama soğuk oda bozulur.',
      en: 'If we shut the generator at night the fuel lasts twice as long. But the cold room will spoil.'
    },
    left: { label: { tr: 'Gece kapat', en: 'Shut it at night' }, fx: { u: 12, f: -8, m: -4 } },
    right: { label: { tr: 'Açık kalsın', en: 'Keep it running' }, fx: { u: -4, m: 3 } }
  },
  {
    id: 'd_post', speaker: 'deniz', minDay: 2,
    text: {
      tr: 'Kaptan, durumumuzu internete yazsam? Belki biri duyar, yardım eder.',
      en: 'Captain, what if I post about us online? Maybe someone hears and helps.'
    },
    left: { label: { tr: 'Sakın, şirket kızar', en: 'No, the company will be furious' }, fx: { t: { deniz: -8 } } },
    right: { label: { tr: 'Yaz ama isim verme', en: 'Post it, no names' }, fx: { mo: { deniz: 8 }, set: 'posted', chain: { id: 'c_news', in: 4 } } }
  },
  {
    id: 'd_visa', speaker: 'levan', minDay: 2,
    text: {
      tr: 'Kaptan... vize... bitiyor. Ben eve gitmek lazım.',
      en: 'Captain... visa... ending. I must go home.'
    },
    left: { label: { tr: 'Acenteyle konuşacağım, söz', en: 'I will talk to the agent, I promise' }, fx: { t: { levan: 10 }, set: 'promiseLevan', chain: { id: 'c_levan', in: 4 } } },
    right: { label: { tr: 'Herkesin derdi var', en: 'Everyone has troubles' }, fx: { t: { levan: -10 }, mo: { levan: -10 } } }
  },
  {
    id: 'd_salary', speaker: 'agent', minDay: 2,
    text: {
      tr: 'Acente telsizde: "Maaşlar haftaya yatıyor, kesin bilgi."',
      en: 'The agent on the radio: "Wages will be paid next week, that\'s certain."'
    },
    left: { label: { tr: 'Mürettebata hemen söyle', en: 'Tell the crew right away' }, fx: { m: 10, set: 'toldSalary', chain: { id: 'c_salary_lie', in: 5 } } },
    right: { label: { tr: 'Emin olana kadar sus', en: 'Keep quiet until sure' }, fx: { t: { hamdi: -3 } } }
  },
  {
    id: 'd_theft', speaker: 'yasar', minDay: 3,
    text: {
      tr: 'Bir koli konserve kayıp. Gece biri kileri açmış.',
      en: 'A box of tins is missing. Someone opened the pantry at night.'
    },
    left: { label: { tr: 'Herkesi topla, sorgula', en: 'Gather everyone, question them' }, fx: { m: -6, t: { yasar: 5, deniz: -4, levan: -4 } } },
    right: { label: { tr: 'Üstüne gitme', en: 'Let it go' }, fx: { f: -6, t: { yasar: -6 } } }
  },
  {
    id: 'd_smuggle', speaker: 'hamdi', minDay: 3,
    text: {
      tr: 'Bir kayık yanaştı. Geminin yedek halatları ve boyaları karşılığında mazot veriyorlar. Kimse görmez.',
      en: 'A skiff came alongside. They offer diesel for the ship\'s spare ropes and paint. Nobody will see.'
    },
    left: { label: { tr: 'Reddet', en: 'Refuse' }, fx: { t: { hamdi: -6 } } },
    right: { label: { tr: 'Takas et', en: 'Trade' }, fx: { u: 25, t: { hamdi: 4 }, set: 'smuggled' } }
  },
  {
    id: 'd_storm_warn', speaker: 'radio', minDay: 3,
    text: {
      tr: 'Telsizde fırtına uyarısı: gece rüzgâr 8 kuvvetine çıkacak.',
      en: 'Storm warning on the radio: wind rising to force 8 tonight.'
    },
    left: { label: { tr: 'Herkes nöbete', en: 'Everyone on watch' }, fx: { m: -6, hp: { all: -4 }, chain: { id: 'c_storm_ok', in: 1 } } },
    right: { label: { tr: 'Demire güven', en: 'Trust the anchor' }, fx: { chain: { id: 'c_storm_bad', in: 1 } } }
  },
  {
    id: 'd_watermaker', speaker: 'riza', minDay: 2,
    text: {
      tr: 'Tatlı su yapıcıyı tamir edebilirim ama parça lazım. Makine dairesindeki yedek pompayı satarsak alırız.',
      en: 'I can fix the watermaker but I need parts. We could sell the spare pump from the engine room.'
    },
    left: { label: { tr: 'Sat, parçayı al', en: 'Sell, buy the parts' }, fx: { w: 25, set: 'soldCargo' } },
    right: { label: { tr: 'Yağmuru bekleyelim', en: 'Wait for rain' }, fx: { t: { riza: -4 } } }
  },
  {
    id: 'd_rain', speaker: 'radio', minDay: 2, wx: 'rain', repeat: true,
    text: {
      tr: 'Yağmur başladı. Güverteye branda gerip yağmur suyu toplayabilirsiniz.',
      en: 'It has started to rain. You could rig tarps on deck to catch rainwater.'
    },
    left: { label: { tr: 'Brandaları gerin', en: 'Rig the tarps' }, fx: { job: 'rain', mo: { deniz: 2 } } },
    right: { label: { tr: 'Yorgunuz, boş ver', en: 'We are tired, skip it' }, fx: { m: 3 } }
  },
  {
    id: 'd_intern', speaker: 'deniz', minDay: 2,
    text: {
      tr: 'Kaptan, burada boşa vakit geçiriyorum. Zabitlik böyle mi öğrenilir? Ne vardiya var ne seyir.',
      en: 'Captain, I am wasting my time here. Is this how you learn to be an officer? No watches, no navigation.'
    },
    left: { label: { tr: 'Köprüüstü vardiyasını sana veriyorum', en: 'The bridge watch is yours' }, fx: { t: { deniz: 8 }, mo: { deniz: 6 } } },
    right: { label: { tr: 'Gemi demirde, vardiya yok', en: 'We are at anchor, no watches' }, fx: { t: { deniz: -6 } } }
  },
  {
    id: 'd_challenge', speaker: 'hamdi', minDay: 4,
    text: {
      tr: 'Herkesin önünde söylüyorum Kaptan: yanlış gidiyorsun.',
      en: 'I am saying it in front of everyone, Captain: you are getting this wrong.'
    },
    left: { label: { tr: 'Sert cevap ver', en: 'Answer sharply' }, fx: { t: { hamdi: -10 }, m: -3, set: 'hamdiEnemy' } },
    right: { label: { tr: 'Ona söz hakkı ver', en: 'Give him a say' }, fx: { t: { hamdi: 8, all: -2 } } }
  },
  {
    id: 'd_feast', speaker: 'yasar', minDay: 3,
    text: {
      tr: 'Soğuk odada bir koyun budu kaldı. Ya bugün ya hiç.',
      en: 'One leg of lamb left in the cold room. Today or never.'
    },
    left: { label: { tr: 'Ziyafet yapalım', en: 'Let us feast' }, fx: { f: -8, m: 12 } },
    right: { label: { tr: 'Saklayın', en: 'Save it' }, fx: { m: -3 } }
  },
  {
    id: 'd_gen_oil', speaker: 'riza', minDay: 3, gen: 'on',
    text: {
      tr: 'Jeneratörün yağı bitiyor. Değiştirmezsem bir haftaya kalmaz yatar.',
      en: 'The generator is low on oil. If I do not change it, it will die within a week.'
    },
    left: { label: { tr: 'Yedek yağı kullan', en: 'Use the spare oil' }, fx: { u: -6 } },
    right: { label: { tr: 'İdare et', en: 'Make do' }, fx: { chain: { id: 'c_gen_fail', in: 3 } } }
  },
  {
    id: 'd_fish', speaker: 'levan', minDay: 2,
    text: {
      tr: 'Levan sabah balık tuttu! Ama hepsi küçük.',
      en: 'Levan caught fish this morning! All small ones, though.'
    },
    left: { label: { tr: 'Hepsini paylaştır', en: 'Share them all' }, fx: { f: 8, mo: { levan: 4 } } },
    right: { label: { tr: 'Levan büyük payı alsın', en: 'Levan gets the big share' }, fx: { f: 5, t: { levan: 8, yasar: -4 } } }
  },
  {
    id: 'd_court', speaker: 'agent', minDay: 4,
    text: {
      tr: 'Acente: "Mahkeme ertelendi. Ne kadar süreceğini bilmiyoruz."',
      en: 'The agent: "The hearing is postponed. We do not know for how long."'
    },
    left: { label: { tr: 'Herkese açıkça söyle', en: 'Tell everyone openly' }, fx: { m: -8, t: { all: 3 } } },
    right: { label: { tr: 'Şimdilik sakla', en: 'Keep it secret for now' }, fx: { set: 'hidCourt' } }
  },
  {
    id: 'd_fever', speaker: 'deniz', minDay: 3,
    text: {
      tr: 'Deniz ateşler içinde, titriyor.',
      en: 'Deniz is burning with fever, shivering.'
    },
    left: { label: { tr: 'Revir çantasını aç', en: 'Open the medical kit' }, fx: { hp: { deniz: 15 }, set: 'usedMeds' } },
    right: { label: { tr: 'Dinlensin, geçer', en: 'Let him rest, it will pass' }, fx: { hp: { deniz: -12 }, t: { deniz: -4 } } }
  },
  {
    id: 'd_advance', speaker: 'riza', minDay: 4,
    text: {
      tr: 'Kızımın düğünü var Kaptan. Kasadan biraz avans verebilir misin?',
      en: 'My daughter is getting married, Captain. Could you advance me something from the safe?'
    },
    left: { label: { tr: 'Ver', en: 'Give it' }, fx: { c: -20, t: { riza: 12, hamdi: -3, yasar: -3 } } },
    right: { label: { tr: 'Kasa herkesin', en: 'The safe belongs to all' }, fx: { t: { riza: -10 } } }
  },
  {
    id: 'd_accuse', speaker: 'hamdi', minDay: 4,
    text: {
      tr: 'Yaşar kileri gizlice kendine ayırıyor, gözümle gördüm.',
      en: 'Yaşar is stashing food for himself, I saw it with my own eyes.'
    },
    left: { label: { tr: 'Yaşar\'ın kamarasını ara', en: 'Search Yaşar\'s cabin' }, fx: { f: 6, t: { yasar: -12, hamdi: 6 } } },
    right: { label: { tr: 'Kanıt yoksa suçlama yok', en: 'No proof, no blame' }, fx: { t: { hamdi: -6, yasar: 4 } } }
  },
  {
    id: 'd_inspection', speaker: 'radio', minDay: 5,
    text: {
      tr: 'Port Azaleasan liman başkanlığı: "Gemide hasta var mı? Kontrole geliyoruz."',
      en: 'Port Azaleasan harbour master: "Anyone sick on board? We are coming to check."'
    },
    left: { label: { tr: '"Herkes iyi" de', en: 'Say "all fine"' }, fx: { m: -2 } },
    right: { label: { tr: 'Doğruyu söyle', en: 'Tell the truth' }, fx: { hp: { all: 6 }, w: 6 } }
  },
  {
    id: 'd_lifeboat', speaker: 'levan', minDay: 4,
    text: {
      tr: 'Levan gece filikanın yanında dolaşırken görüldü.',
      en: 'Levan was seen hanging around the lifeboat at night.'
    },
    left: { label: { tr: 'Onunla konuş', en: 'Talk to him' }, fx: { t: { levan: 6 }, mo: { levan: 4 } } },
    right: { label: { tr: 'Filikayı kilitle', en: 'Lock the lifeboat' }, fx: { t: { levan: -10 }, mo: { levan: -8 } } }
  },

  // ---------- ZİNCİR KARTLAR (yalnızca bir karar sonucu gelir) ----------
  {
    id: 'c_rumor_true', speaker: 'agent', chainOnly: true,
    text: {
      tr: 'Acente telsizde: "Armatör iflas başvurusu yaptı." Mürettebat konuşmanı duydu. Bakışlar sana döndü.',
      en: 'The agent on the radio: "The owner has filed for bankruptcy." The crew overheard. All eyes turn to you.'
    },
    left: { label: { tr: 'Yanıldığını kabul et', en: 'Admit you were wrong' }, fx: { t: { all: -3 }, m: -2 } },
    right: { label: { tr: '"Bu da bir oyun, bekleyin"', en: '"This is a ploy, wait"' }, fx: { t: { all: -8 } } }
  },
  {
    id: 'c_drunk', speaker: 'riza', chainOnly: true,
    text: {
      tr: 'Rıza sarhoşken makine dairesinde düştü. Elini yaktı.',
      en: 'Rıza fell in the engine room while drunk. He burned his hand.'
    },
    left: { label: { tr: 'Yarasını sar, konuş', en: 'Dress the wound, talk to him' }, fx: { hp: { riza: -6 }, t: { riza: 5 } } },
    right: { label: { tr: 'Herkesin önünde azarla', en: 'Scold him in front of all' }, fx: { hp: { riza: -10 }, t: { riza: -8 }, set: 'discipline' } }
  },
  {
    id: 'c_news', speaker: 'deniz', chainOnly: true,
    text: {
      tr: 'Paylaşım yayıldı! Bir haber sitesi telsizle bağlanmak istiyor.',
      en: 'The post went viral! A news site wants to reach us by radio.'
    },
    left: { label: { tr: 'Konuşma', en: 'Decline' }, fx: { m: -4, t: { deniz: -5 } } },
    right: { label: { tr: 'Konuş, durumu anlat', en: 'Talk, tell our story' }, fx: { m: 8, f: 12, w: 12, set: 'media' } }
  },
  {
    id: 'c_levan', speaker: 'agent', chainOnly: true,
    text: {
      tr: 'Acente: "Levan için yapabileceğimiz bir şey yok." Levan sana bakıyor.',
      en: 'The agent: "There is nothing we can do for Levan." Levan is looking at you.'
    },
    left: { label: { tr: 'Gerçeği söyle', en: 'Tell him the truth' }, fx: { t: { levan: -4 }, mo: { levan: -10 } } },
    right: { label: { tr: '"Yolda" de', en: 'Say "it is on its way"' }, fx: { t: { levan: 3 }, set: 'liedLevan' } }
  },
  {
    id: 'c_salary_lie', speaker: 'hamdi', chainOnly: true,
    text: {
      tr: 'Hafta geçti, para yok. "Kesin bilgi" dediğin buydu, ha?',
      en: 'The week is over, no money. So that was your "certain" news?'
    },
    left: { label: { tr: 'Acente bizi kandırdı', en: 'The agent lied to us' }, fx: { m: -8, t: { all: -4 } } },
    right: { label: { tr: 'Sabredin, yakında', en: 'Be patient, soon' }, fx: { m: -4, t: { hamdi: -10, all: -6 } } }
  },
  {
    id: 'c_storm_ok', speaker: 'radio', chainOnly: true,
    text: {
      tr: 'Fırtına geçti. Nöbet sayesinde demirin taradığını erken fark ettiniz.',
      en: 'The storm passed. Thanks to the watch you caught the anchor dragging early.'
    },
    left: { label: { tr: 'Herkese teşekkür et', en: 'Thank everyone' }, fx: { m: 6, t: { all: 2 } } },
    right: { label: { tr: 'Hasarı kontrol et', en: 'Check for damage' }, fx: { h: 5 } }
  },
  {
    id: 'c_storm_bad', speaker: 'riza', chainOnly: true,
    text: {
      tr: 'Gece demir taradı, gövde kayalara sürttü! Sintineye su doluyor.',
      en: 'The anchor dragged overnight and the hull scraped the rocks! The bilge is flooding.'
    },
    left: { label: { tr: 'Pompaları çalıştır', en: 'Run the pumps' }, fx: { u: -12, h: -10 } },
    right: { label: { tr: 'Kovalarla boşaltın', en: 'Bail with buckets' }, fx: { h: -15, hp: { all: -6 }, m: -6 } }
  },
  {
    id: 'c_gen_fail', speaker: 'riza', chainOnly: true,
    text: {
      tr: 'Jeneratör durdu. Karanlıktayız.',
      en: 'The generator has died. We are in the dark.'
    },
    left: { label: { tr: 'Rıza makineye insin', en: 'Send Rıza below' }, fx: { gen: 'off', job: 'gen' } },
    right: { label: { tr: 'Soğuk odayı boşaltın', en: 'Empty the cold room' }, fx: { gen: 'off', f: -12, m: 4 } }
  },

  // ---------- GECE KARTLARI ----------
  {
    id: 'n_whisper', speaker: 'yasar', night: true,
    text: {
      tr: 'Gece kapın çalınıyor. Yaşar fısıldıyor: "Hamdi bir şeyler çeviriyor."',
      en: 'A knock at night. Yaşar whispers: "Hamdi is up to something."'
    },
    left: { label: { tr: 'Teşekkür et', en: 'Thank him' }, fx: { t: { yasar: 5, hamdi: -4 } } },
    right: { label: { tr: 'Dedikodu yapma', en: 'No gossip' }, fx: { t: { yasar: -5 } } }
  },
  {
    id: 'n_bottle', speaker: 'deck', night: true,
    text: {
      tr: 'Güvertede şarkı söyleniyor. Biri bir şişe bulmuş.',
      en: 'Singing on deck. Someone found a bottle.'
    },
    left: { label: { tr: 'Bırak eğlensinler', en: 'Let them have fun' }, fx: { m: 8, hp: { all: -2 } } },
    right: { label: { tr: 'Şişeyi denize at', en: 'Throw it overboard' }, fx: { m: -6, t: { all: -2 } } }
  },
  {
    id: 'n_chain', speaker: 'deck', night: true,
    text: {
      tr: 'Rüzgâr dönüyor, demir zinciri gıcırdıyor.',
      en: 'The wind shifts and the anchor chain groans.'
    },
    left: { label: { tr: 'Kalk, kontrol et', en: 'Get up and check' }, fx: { h: 4 } },
    right: { label: { tr: 'Uyumaya devam', en: 'Keep sleeping' }, fx: { h: -6 } }
  },
  {
    id: 'n_nightmare', speaker: 'captain', night: true,
    text: {
      tr: 'Saat 03.00. Kabusla uyanıyorsun. {ship} çok sessiz.',
      en: '03:00. You wake from a nightmare. The {ship} is far too quiet.'
    },
    left: { label: { tr: 'Nöbetçiyle konuş', en: 'Talk to the watch' }, fx: { t: { deniz: 4 }, m: 2 } },
    right: { label: { tr: 'Jurnale yaz', en: 'Write in the log' }, fx: { m: 1 } }
  },
  {
    id: 'n_fight', speaker: 'deck', night: true, minDay: 3,
    text: {
      tr: 'Gece nöbetinde Levan ile Deniz kavga etti.',
      en: 'Levan and Deniz got into a fight on night watch.'
    },
    left: { label: { tr: 'Levan\'ı haklı bul', en: 'Side with Levan' }, fx: { t: { levan: 6, deniz: -6 } } },
    right: { label: { tr: 'İkisini de cezalandır', en: 'Punish them both' }, fx: { t: { levan: -3, deniz: -3 }, m: -2 } }
  },
  {
    id: 'n_lights', speaker: 'deck', night: true,
    text: {
      tr: 'Uzakta bir geminin ışıkları. Telsizle çağırsan mı?',
      en: 'Lights of a ship in the distance. Call it on the radio?'
    },
    left: { label: { tr: 'Çağır', en: 'Call it' }, fx: { f: 6, w: 6, u: -3 } },
    right: { label: { tr: 'Uğraşma', en: 'Don\'t bother' }, fx: {} }
  },
  {
    id: 'n_rats', speaker: 'yasar', night: true,
    text: {
      tr: 'Fareler kileri bulmuş.',
      en: 'Rats have found the pantry.'
    },
    left: { label: { tr: 'Tuzak kur', en: 'Set traps' }, fx: { f: -4 } },
    right: { label: { tr: 'Yiyecekleri yukarı taşı', en: 'Move food up high' }, fx: { f: -8, m: 2 } }
  },
  {
    id: 'n_pact', speaker: 'hamdi', night: true, minDay: 5,
    text: {
      tr: 'Hamdi kamarana geldi: "Bu gidişle millet sana dönecek. Benimle anlaş."',
      en: 'Hamdi comes to your cabin: "The crew will turn on you. Make a deal with me."'
    },
    left: { label: { tr: 'Anlaş', en: 'Make the deal' }, fx: { t: { hamdi: 12, all: -3 }, set: 'pactHamdi' } },
    right: { label: { tr: 'Kapıyı göster', en: 'Show him the door' }, fx: { t: { hamdi: -12 }, set: 'hamdiEnemy' } }
  }
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
