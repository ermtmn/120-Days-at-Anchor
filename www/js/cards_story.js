// Ana hikâye: armatör gemiyi sigorta parası için terk etti ve fırtınada batsın diye açık suya demirletti.
// Mürettebat gemide kalıyor; inen, birikmiş maaşından vazgeçmiş sayılıyor.
// Bayraklar: claim (terk edilmiş gemi başvurusu) → case (dosya açıldı) → evidence (kanıtlar gitti) → wages (maaşlara teminat).
// Haftalık haberler her 7. günde gelir (week), tarihli olaylar onDay ile. Gün 1 haziran ortası, gün 200 yıl sonu.
import { K } from './cards_s1.js';
const W = (week, need) => need ? { week, need } : { week };
const D = (n, extra = {}) => ({ onDay: n, chainOnly: true, ...extra });
const C = { chainOnly: true };

export const CARDS_STORY = [
  // ---------- 1–5. hafta: "üç gün" ----------
  K('wk1', 'radio', W(1), [
    'Telsizde ITF (uluslararası denizci sendikası) müfettişi: "Üç gün denmiş, bir hafta olmuş. Resmî başvuru yaparsanız dosyanızı ben takip ederim. Acente bundan hoşlanmaz."',
    'On the radio, an ITF (international seafarers\' union) inspector: "They told you three days, and it has been a week. File a formal complaint and I will follow it myself. The agent won\'t like it."'],
    ['Başvur, sendika devreye girsin', 'File it, bring in the union', { set: 'itf', t: { all: 3 }, m: 3 }],
    ['Acenteyi kızdırma, bekle', 'Don\'t anger the agent, wait', { set: 'agentSide', f: 4, mo: { hamdi: -3, deniz: -3 } }]),
  K('wk2', 'agent', W(2), [
    'Liman başkanlığından bir bot yanaştı: insani yardım olarak erzak ve su getirmişler. Karşılığında herkesin ifadesini almak istiyorlar; ifadeler rapora girecek.',
    'A launch from the harbour master comes alongside with food and water as humanitarian aid. In return they want statements from everyone for their report.'],
    ['İfadeleri ver, erzakı al', 'Give statements, take the supplies', { f: 14, fKind: 'cans', w: 12, set: 'statements', mo: { riza: -3 } }],
    ['Önce armatöre soralım', 'Let us ask the owner first', { f: 5, fKind: 'cans', w: 5 }]),
  K('wk3', 'agent', W(3), [
    'Acente: "Üç gün dedik, biliyorum. Armatör şimdi on gün daha diyor." Telsizi kapatınca arkanda Deniz\'i gördün; her şeyi duydu.',
    'Agent: "We said three days, I know. Now the owner says ten more." When you switch off the radio, you see Deniz behind you; he heard everything.'],
    ['Herkese açık açık söyle', 'Tell everyone plainly', { t: { all: 4 }, m: -5 }],
    ['Deniz\'den susmasını iste', 'Ask Deniz to keep quiet', { t: { deniz: -5 }, set: 'hidHearing', chain: { id: 'c_hearing_out', in: 4 } }]),
  K('c_hearing_out', 'hamdi', C, [
    'Hamdi salonda: "On gün daha demişler, öyle mi? Deniz söyledi. Bize ne zaman söyleyecektin kaptan?"',
    'Hamdi in the mess: "Ten more days, is it? Deniz told us. When were you going to tell us, captain?"'],
    ['Özür dile', 'Apologise', { t: { all: -3 }, m: 2 }],
    ['"Panik çıkmasın diye"', '"I didn\'t want a panic"', { t: { all: -6, hamdi: -4 } }]),
  K('wk4', 'radio', W(4), [
    'Armatörün ofisi boşalmış, telefonları kapalı. ITF müfettişi: "Bunun adı terk edilmiş gemi. Başvurursanız sigorta maaşları ödemek zorunda kalabilir. Evrak için biraz para gerekir."',
    'The owner\'s office is empty and the phones are off. The ITF inspector: "This is called an abandoned ship. If you file for it, the insurer may have to pay your wages. The papers cost some money."'],
    ['Başvuruyu yap', 'File the claim', { set: 'claim', c: -10, t: { riza: 4, hamdi: 4 } }],
    ['Armatörden haber bekleyelim', 'Wait for word from the owner', { mo: { all: 2 }, t: { deniz: -3, nehir: -3 } }]),
  K('wk5', 'radio', W(5, 'itf'), [
    'ITF müfettişi botla geldi. Gemiyi gezdi, kumanyayı gördü, fotoğraf çekti. "Yalnız değilsiniz" dedi; yanında iki koli erzak ve ilaç bıraktı.',
    'The ITF inspector came out by boat. He walked the ship, saw the pantry, took photos. "You are not alone," he said, and left two boxes of food and medicine.'],
    ['Mürettebatı topla, konuşsun', 'Gather the crew, let him speak', { f: 8, fKind: 'lentil', hp: { all: 6 }, m: 6, t: { all: 2 } }],
    ['Önce kaptanla konuşsun', 'Let him talk to the captain first', { f: 8, fKind: 'lentil', hp: { all: 6 }, m: 2, set: 'itfPrivate' }]),
  K('wk5b', 'agent', W(5, '!itf'), [
    'Acente, armatörün "son iyi niyet jesti" olarak bir varil mazot gönderdi. Yanında bir not: "Sendikaya gitmeyen mürettebat unutulmaz."',
    'The agent sends a drum of diesel as the owner\'s "last gesture of goodwill." With it, a note: "A crew that stays away from the union will not be forgotten."'],
    ['Mazotu al, notu herkese oku', 'Take the fuel, read the note to all', { u: 10, m: -3, t: { all: 2 } }],
    ['Mazotu al, notu sakla', 'Take the fuel, hide the note', { u: 10 }]),
  // ---------- 6–12. hafta: sessizlik ----------
  K('wk6', 'deniz', W(6), [
    'Deniz telefonu uzatıyor: bir haber sitesi gemiyi yazmış. "Unutulan gemi: açıkta sekiz denizci." Altında yüzlerce yorum var.',
    'Deniz holds out his phone: a news site has written about the ship. "The forgotten ship: eight sailors at anchor." Hundreds of comments below.'],
    ['Röportaj ver', 'Give an interview', { set: 'media', m: 6, mo: { deniz: 6 }, t: { hamdi: -3 } }],
    ['Sessiz kal, şirketi kızdırma', 'Stay quiet, don\'t anger the company', { mo: { deniz: -5 }, t: { deniz: -4 } }]),
  K('wk7', 'agent', W(7), [
    'Acente bir kâğıt gönderdi: "Gemiden inen, birikmiş maaşından vazgeçmiş sayılır." Herkes adına imzalaman isteniyor.',
    'The agent has sent a paper: "Anyone who leaves the ship gives up all unpaid wages." You are asked to sign it for everyone.'],
    ['İmzala, düzeni koru', 'Sign it, keep order', { set: 'signedWatch', m: -4, t: { riza: 3 } }],
    ['Mürettebatla konuşmadan imzalama', 'Not without asking the crew', { t: { all: 3 }, h: -3 }]),
  K('wk8', 'radio', W(8), [
    'Telsizde terk edilmiş başka bir gemiden ses: "Biz üç yüz gündür bekliyoruz. Siz dayanın, kavga etmeyin; birbirinizi yiyen gemiler batıyor."',
    'A voice from another abandoned ship on the radio: "We have been waiting three hundred days. Hold on and don\'t fight; ships that turn on themselves go down."'],
    ['Herkese hoparlörden dinlet', 'Put it on the speaker for all', { m: 5, r: { 'deniz|hamdi': 5, 'hamdi|levan': 5 } }],
    ['Kendine sakla', 'Keep it to yourself', { mo: { all: -1 } }]),
  K('wk9', 'radio', W(9, 'claim'), [
    'ITF müfettişi: "Başvurunuz kabul edildi. Geminiz artık resmen terk edilmiş gemiler listesinde. Ama gemi boş kalırsa dosya düşer; sona kadar orada olmanız şart."',
    'The ITF inspector: "Your claim is accepted. Your ship is now officially on the list of abandoned ships. But if she is left empty the case falls; you must stay to the end."'],
    ['Herkese anlat, söz al', 'Tell everyone, get their word', { set: 'case', t: { all: 5 }, m: 6 }],
    ['Şimdilik söyleme', 'Say nothing for now', { set: 'case' }]),
  K('wk9b', 'agent', W(9, '!claim'), [
    'Acente ağzından kaçırdı: "Kâğıt üstünde o gemide kimse yok." Başvuru yapmadığınız için sizi kimse aramıyor.',
    'The agent lets it slip: "On paper there is nobody on that ship." You never filed a claim, so nobody is looking for you.'],
    ['Şimdi başvur, geç cezasıyla', 'File now, pay the late fee', { set: 'claim', c: -15, m: -2 }],
    ['Armatöre bir şans daha', 'Give the owner one more chance', { m: -6, t: { riza: -4, nehir: -4 } }]),
  K('wk10', 'yasar', W(10), [
    'Yaşar kileri saydı: "Kaptan, bu gidişle kışı göremeyiz." Limandaki bir lokanta sahibi telsizle aradı: haberlerde görmüş, yemek göndermek istiyor.',
    'Yaşar counted the pantry: "Captain, at this rate we won\'t see winter." A restaurant owner in port calls on the radio: he saw the news and wants to send food.'],
    ['Kabul et, teşekkür et', 'Accept, thank him', { f: 12, fKind: 'rice', m: 4 }],
    ['Gururumuz var, reddet', 'We have our pride, refuse', { t: { hamdi: 4 }, mo: { yasar: -6, levan: -3 } }]),
  K('wk11', 'agent', W(11), [
    'Acente: "Armatörden bir teklif: maaşların yarısı nakit, hemen. Karşılığında gemiyi bırakıp karaya çıkacaksınız ve kalan alacağınızdan vazgeçeceksiniz."',
    'Agent: "An offer from the owner: half your wages in cash, now. In return you leave the ship, go ashore and give up the rest."'],
    ['Mürettebata oylat', 'Put it to a vote', { set: 'vote', t: { all: 4 }, chain: { id: 'c_vote', in: 1 } }],
    ['Reddet: ya hepsi ya hiç', 'Refuse: all or nothing', { set: 'refusedHalf', t: { hamdi: 4, riza: -5, levan: -6 }, m: -3 }]),
  K('c_vote', 'hamdi', C, [
    'Oylama yapıldı. Levan teklifi kabul edip gitmek istiyor, Rıza kararsız; Hamdi, Yaşar ve Deniz sonuna kadar kalmak istiyor. Son söz senin.',
    'The vote is in. Levan wants to take the offer and go, Rıza is undecided; Hamdi, Yaşar and Deniz want to stay to the end. The last word is yours.'],
    ['Çoğunluk: kalıyoruz', 'Majority: we stay', { t: { riza: -5, levan: -5, hamdi: 4 }, r: { 'hamdi|levan': -5, 'hamdi|riza': -5 } }],
    ['Gitmek isteyen gitsin', 'Whoever wants to go may go', { leave: ['levan'], m: -6, t: { riza: 4 } }]),
  K('wk12', 'radio', W(12), [
    'Sonbahar geldi. Sahil güvenlik telsizle uyardı: önümüzdeki hafta lodos bekleniyor, demir zinciri ve gövde kontrol edilmeli.',
    'Autumn is here. The coast guard warns by radio: a southwester is expected next week, check the anchor chain and hull.'],
    ['Hamdi ve Levan zinciri kontrol etsin', 'Hamdi and Levan check the chain', { h: 8, hp: { hamdi: -3, levan: -3 }, r: { 'hamdi|levan': 5 } }],
    ['Zincir sağlam, uğraşma', 'The chain is fine, leave it', { chain: { id: 'c_storm_bad', in: 6 } }]),
  // ---------- 13–20. hafta: neden buradayız ----------
  K('wk13', 'radio', W(13, 'case'), [
    'ITF müfettişi sesini alçalttı: "Armatör bu geminin sigortasını sizi demire göndermeden iki hafta önce iki katına çıkarmış. Gemi batarsa para alıyor. Her şeyi yazın."',
    'The ITF inspector lowers his voice: "The owner doubled this ship\'s insurance two weeks before he sent you to anchor. If she sinks, he gets paid. Write everything down."'],
    ['Herkes işbaşına: ölç, yaz, onar', 'All hands: measure, log, repair', { set: 'shine', h: 6, hp: { all: -3 }, t: { all: 3 } }],
    ['Bu bilgi şimdilik bende kalsın', 'I keep this to myself for now', { m: -2, set: 'hidInsurance' }]),
  K('wk13b', 'deniz', W(13, '!case'), [
    'Deniz: "Kaptan, sosyal medyada bir kampanya başlamış: \'Denizcileri eve getirin.\' Binlerce kişi imzalamış."',
    'Deniz: "Captain, a campaign has started online: \'Bring the sailors home.\' Thousands have signed."'],
    ['Kampanyaya video gönder', 'Send them a video', { set: 'media', m: 6, mo: { deniz: 5 } }],
    ['Umutlanmayın, bekleyelim', 'Don\'t get your hopes up', { t: { deniz: -3 } }]),
  K('wk14', 'riza', W(14), [
    'Rıza makine dairesinden çıktı, yüzü yağ içinde: "Jeneratörün yatağı gidiyor kaptan. Bir parça lazım, yoksa bütün kış karanlıkta geçecek."',
    'Rıza comes up from the engine room, face covered in oil: "The generator bearing is going, captain. We need a part or the whole winter will be dark."'],
    ['Son parayla parçayı getirt', 'Spend our last money on the part', { c: -12, t: { riza: 6 }, mo: { riza: 4 } }],
    ['İdare et Rıza', 'Make do, Rıza', { t: { riza: -4 }, chain: { id: 'c_gen_fail', in: 3 } }]),
  K('wk15', 'riza', W(15), [
    'Ambarda diz boyu su var. Rıza elinde fenerle geldi: "Deniz suyu sintine borusundan geri geliyor. Çekvalfin klapesi yok kaptan. Aşınmamış. Sökülmüş."',
    'There is knee-deep water in the hold. Rıza comes with a torch: "The sea is running back through the bilge line. The flap of the check valve is gone, captain. Not worn out. Taken out."'],
    ['Herkese söyle', 'Tell everyone', { h: -4, t: { all: 4 }, m: -5, set: 'toldFlap' }],
    ['"Bu ikimizin arasında kalsın"', '"This stays between us"', { h: -4, t: { riza: 5 }, set: 'hidFlap', chain: { id: 'c_flap_out', in: 5 } }]),
  K('wk15b', 'deck', W(15), [
    'Ambarda diz boyu su var. Deniz suyu sintine borusundan geri geliyor: çekvalfin klapesi yerinde yok. Aşınmamış. Biri sökmüş.',
    'There is knee-deep water in the hold. The sea is running back through the bilge line: the flap of the check valve is gone. Not worn out. Someone took it out.'],
    ['Herkese söyle', 'Tell everyone', { h: -4, t: { all: 4 }, m: -5, set: 'toldFlap' }],
    ['Şimdilik kimseye söyleme', 'Tell nobody for now', { h: -4, set: 'hidFlap', chain: { id: 'c_flap_out', in: 5 } }]),
  K('c_flap_out', 'nehir', C, [
    'Nehir makine jurnalini önüne koydu: "Sintineyi günde iki kez basıyoruz ama kimse nedenini sormuyor. Ben soruyorum. O parça nerede kaptan?"',
    'Nehir puts the engine log in front of you: "We pump the bilge twice a day and nobody asks why. I am asking. Where is that part, captain?"'],
    ['Her şeyi anlat', 'Tell her everything', { t: { nehir: 7, all: -1 } }],
    ['"Eski gemi, olur böyle"', '"Old ship, it happens"', { t: { nehir: -8, all: -2 } }]),
  K('wk16', 'radio', W(16), [
    '"Mayday, Mayday." Kıyının öbür ucunda, terk edilmiş bir gemi demirini koparmış. Adamlarını almışlar, gemi yarım saatte batmış. Sahibi bizim armatörle aynı kişi.',
    '"Mayday, Mayday." Down the coast an abandoned ship has broken from her anchor. Her men were lifted off; she sank in half an hour. Her owner is the same man as ours.'],
    ['Demir nöbetini ikiye çıkar', 'Double the anchor watch', { h: 5, hp: { all: -2 }, t: { all: 3 } }],
    ['Telsizi kapat, moral bozulmasın', 'Switch it off, spare them', { t: { all: -3 }, m: 2 }]),
  K('wk17', 'hamdi', W(17), [
    'Güverteye boyayla yazılmış: "PARÇAYI KİM ALDI?" Hamdi bütün kamaraların aranmasını istiyor: "Aramızda biri bizi batırıyor kaptan."',
    'Painted on the deck: "WHO TOOK THE PART?" Hamdi wants every cabin searched: "One of us is sinking us, captain."'],
    ['Arayın, önce benimkinden başlayın', 'Search them, mine first', { t: { hamdi: 5, all: 1 }, m: -6, set: 'searched' }],
    ['Kimseyi suçlamadan bekleyeceğiz', 'We wait and accuse nobody', { t: { hamdi: -5, levan: 3, tarik: 2 }, m: -1 }]),
  K('wk18', 'agent', W(18), [
    'Acente: "O parçayı kimin söktüğünü biliyorum. Adını söylerim. Karşılığında jurnalin aslını bana verirsiniz."',
    'Agent: "I know who took that part out. I will give you the name. In return you give me the original log."'],
    ['"O isim senin değil, benim meselem"', '"That name is my business, not yours"', { t: { all: 5 }, m: 2 }],
    ['Jurnali ver, adı öğren', 'Hand over the log, get the name', { set: 'gaveLog', c: 6, t: { nehir: -10, all: -4 } }]),
  K('wk19', 'levan', W(19), [
    'Levan üç gecedir sintine pompasının başında, kimse istemeden. Yemiyor, uyumuyor. "Ben basarım kaptan. Siz uyuyun."',
    'For three nights Levan has been at the bilge pump without being asked. He does not eat or sleep. "I will pump, captain. You all sleep."'],
    ['Yanında kal, birlikte basın', 'Stay and pump beside him', { t: { levan: 6 }, mo: { levan: 5 }, h: 3 }],
    ['Yatağa gönder', 'Send him to bed', { hp: { levan: 5 }, mo: { levan: -3 } }]),
  K('st_confess', 'levan', D(136), [
    'Levan yağlı bir bezi masaya koyup açtı: klape. "Ben söktüm. Acente annemin ameliyat parasını verdi. \'Gemi yavaş batar, sizi alırlar\' dedi. Yalan söyledi. Ben de size yalan söyledim."',
    'Levan puts an oily rag on the table and opens it: the flap. "I took it out. The agent paid for my mother\'s operation. He said she would sink slowly and they would take us off. He lied. And I lied to you."'],
    ['"Getirdin ya. Şimdi yerine tak."', '"You brought it back. Now fit it."', { h: 8, set: 'flapBack', t: { levan: 10, all: -2 }, mo: { levan: 6 }, r: { 'hamdi|levan': -8, 'levan|riza': -4 } }],
    ['"Kamarana git. Seninle konuşmam yok."', '"Go to your cabin. I have nothing to say."', { h: 8, set: 'flapBack', t: { levan: -8, hamdi: 5 }, mo: { levan: -10 }, r: { 'hamdi|levan': -5 } }]),
  K('st_confess_b', 'deck', D(136, { gone: 'levan' }), [
    'Boş kamaranın yatağı altında yağlı bir bez bulundu. İçinde çekvalfin klapesi, üstünde bir not: "Acente annemin ameliyat parasını verdi. Affedin."',
    'Under the bunk in the empty cabin someone finds an oily rag. Inside is the check-valve flap and a note: "The agent paid for my mother\'s operation. Forgive me."'],
    ['Parçayı yerine takın, notu sakla', 'Fit the part, keep the note', { h: 8, set: 'flapBack', t: { all: 2 }, m: -3 }],
    ['Notu herkese oku', 'Read the note to everyone', { h: 8, set: 'flapBack', t: { all: 4 }, m: -6 }]),
  K('st_table', 'yasar', D(138), [
    'Yaşar sofraya bir tabak eksik koymadı. Levan\'ın tabağı yerinde duruyor, Levan kapıda bekliyor. Kimse ona bakmıyor.',
    'Yaşar has not set one plate fewer. Levan\'s plate is in its place and Levan is waiting at the door. Nobody looks at him.'],
    ['Sandalyesini sen çek', 'Pull out his chair yourself', { t: { levan: 8, yasar: 5, hamdi: -4 }, r: { 'levan|yasar': 5 } }],
    ['Yemeğini kamarasına götür', 'Take his meal to his cabin', { t: { levan: 3 }, mo: { levan: -2 }, m: 1 }]),
  K('wk20', 'radio', W(20, 'case'), [
    'ITF müfettişi: "Parça ve jurnal elinizdeyse bu artık maaş dosyası değil, sigorta dolandırıcılığı. Fotoğrafları bugün gönderin. Parçayı kimin söktüğünü de yazmanız gerekecek."',
    'The ITF inspector: "If you hold the part and the log, this is no longer a wage case. It is insurance fraud. Send the photos today. You will also have to write down who took it out."'],
    ['Hepsini gönder, adı da yaz', 'Send it all, name included', { set: 'evidence', m: 3, t: { nehir: 5, hamdi: 3, levan: -6 } }],
    ['Gönder, "adı biz biliyoruz" de', 'Send it, say "we know the name"', { set: 'evidence', t: { all: 4, levan: 6 }, c: -4 }]),
  K('wk20b', 'radio', W(20, '!case'), [
    'ITF müfettişi sizi kendisi buldu: "Neden hiç başvurmadınız? Hâlâ geç değil. Ama gemide kalmanız ve her şeyi yazmanız gerekiyor."',
    'The ITF inspector has found you himself: "Why did you never file? It is not too late. But you must stay aboard and write everything down."'],
    ['Bugün başvur', 'File today', { set: 'case', c: -10, m: 5, t: { all: 3 } }],
    ['Kimseye güvenmiyorum artık', 'I trust nobody any more', { m: -5, t: { nehir: -5, deniz: -4 } }]),
  // ---------- 21–25. hafta: kış ----------
  K('wk21', 'hamdi', W(21), [
    'Hamdi, Levan\'ın nöbet adını çizelgeden silmiş: "Demirimi ona emanet etmem." Levan duydu, bir şey demedi.',
    'Hamdi has struck Levan off the watch list: "I won\'t trust him with my anchor." Levan heard and said nothing.'],
    ['Adını kendi elinle geri yaz', 'Write his name back yourself', { t: { levan: 7, hamdi: -5 }, mo: { levan: 5 } }],
    ['İkisine aynı nöbeti ver', 'Give them the same watch', { r: { 'hamdi|levan': 9 }, t: { hamdi: -2 }, m: -1 }]),
  K('wk22', 'radio', W(22), [
    'Limandaki denizci evi battaniye, eldiven ve kuru üzüm toplamış. "Hava izin verirse yarın çıkarız. Yanında kimin mektubu varsa verin, biz postalarız."',
    'The seamen\'s mission in port has collected blankets, gloves and raisins. "If the weather lets us, we come tomorrow. Have your letters ready, we will post them."'],
    ['Herkes mektup yazsın', 'Everyone writes a letter', { f: 8, fKind: 'sugar', hp: { all: 5 }, m: 8 }],
    ['Yanlarında mazot da getirsinler', 'Ask them to bring diesel too', { f: 4, fKind: 'sugar', u: 14, hp: { all: 3 }, m: 3 }]),
  K('wk23', 'agent', W(23), [
    'Acentenin telsizi üç haftadır cevap vermiyor. Bugün frekansta başka bir ses var: "Bu hat kapatıldı." Artık kıyıda bizim için konuşan kimse yok.',
    'The agent\'s radio has not answered for three weeks. Today another voice is on the channel: "This line is closed." Nobody ashore speaks for us now.'],
    ['Liman başkanlığını doğrudan ara', 'Call the harbour master directly', { w: 10, f: 5, fKind: 'cans', t: { all: 3 } }],
    ['Kendi işimizi kendimiz göreceğiz', 'We look after ourselves', { m: 2, t: { hamdi: 5, riza: 3 } }]),
  K('wk24', 'tarik', W(24), [
    'Tarık telsizde Zeynep\'e düğünü üçüncü kez erteletti. Şaka yapmaya çalıştı, sesi çıkmadı. "Kaptan, yıl bitmeden eve döner miyiz? Doğru söyle."',
    'Tarık has asked Zeynep over the radio to put off the wedding a third time. He tried to joke and no sound came. "Captain, are we home before the year ends? Tell me the truth."'],
    ['"Bilmiyorum. Ama birlikte döneceğiz."', '"I don\'t know. But we go back together."', { t: { tarik: 8, all: 1 }, mo: { tarik: 3 } }],
    ['"Dönersin, söz"', '"You will, I promise"', { mo: { tarik: 8 }, set: 'promiseTarik' }]),
  K('wk25', 'agent', W(25), [
    'Acente aylar sonra botla geldi, ilk kez gülümsüyor: "Maaşların tamamı, otel, uçak bileti. Tek şart: bu akşam gemide kimse kalmayacak." Gökyüzüne bakıp duruyor.',
    'After months the agent comes by boat, smiling for the first time: "Full wages, a hotel, plane tickets. One condition: tonight nobody stays on the ship." He keeps looking at the sky.'],
    ['"Fırtına mı geliyor?" diye sor', 'Ask him: "Is a storm coming?"', { set: 'refusedOffer', t: { all: 6 }, m: -2, chain: { id: 'c_offer_no', in: 1 } }],
    ['Teklifi herkese oku, kendileri seçsin', 'Read it out, let them choose', { set: 'refusedOffer', t: { all: 3 }, m: -4, chain: { id: 'c_offer_vote', in: 1 } }]),
  K('c_offer_no', 'nehir', C, [
    'Nehir hava haritasını serdi: "Altı gün sonra 10 kuvvet. Gemi boş olsaydı kimse bir şey sormayacaktı. Bizi değil, tanıkları indirmek istiyor."',
    'Nehir spreads the weather chart: "Force 10 in six days. With the ship empty nobody would ask a thing. He isn\'t taking us off. He is taking off the witnesses."'],
    ['"O zaman gemiyi yüzdüreceğiz"', '"Then we keep her afloat"', { m: 6, t: { nehir: 5, all: 2 } }],
    ['Hepsini jurnale yaz', 'Write it all in the log', { set: 'evidence', t: { nehir: 7 } }]),
  K('c_offer_vote', 'deck', C, [
    'Masada kâğıt elden ele dolaştı. Kimse imzalamadı. En son Yaşar kâğıdı katlayıp ocağa attı: "Çay altına iyi geldi."',
    'The paper went round the table. Nobody signed. In the end Yaşar folded it and put it in the galley fire: "Good for the tea."'],
    ['Hepsine teşekkür et', 'Thank every one of them', { t: { all: 4 }, m: 6 }],
    ['"Şimdi fırtınaya hazırlanalım"', '"Now let us get ready for the storm"', { h: 5, t: { hamdi: 4, riza: 3 } }]),
  // ---------- Büyük fırtına (180–187) ----------
  K('st_warn', 'radio', D(180), [
    'Sahil güvenlik bütün gemilere: "İki gün içinde 10 kuvvetinde lodos. Korunaklı limana girin." Bizim makinemiz yürütmüyor, limanımız yok. Demirimiz var.',
    'Coast guard to all ships: "Southwesterly force 10 within two days. Make for shelter." Our engine cannot move us and we have no port. We have an anchor.'],
    ['İki gün herkes hazırlık yapsın', 'Two days of preparation, all hands', { h: 12, hp: { all: -4 }, u: -3, set: 'stormReady' }],
    ['Dinlenin, güç toplayın', 'Rest and gather strength', { hp: { all: 6 }, m: 2 }]),
  K('wk26', 'riza', W(26), [
    'Fırtına vurdu. Deniz güverteyi aşıyor, ambarda su yükseliyor. Rıza bağırıyor: "Pompaya mazot mu vereyim, zincire makine gücü mü? İkisine yetmez!"',
    'The storm has hit. Seas break over the deck and water is rising in the hold. Rıza shouts: "Fuel to the pump or power to the windlass? There isn\'t enough for both!"'],
    ['Pompa: gemiyi boşaltın', 'The pump: empty the ship', { u: -8, h: -6, hp: { all: -4 }, t: { riza: 4 }, set: 'stormFought' }],
    ['Zincir: demiri tut, kovayla boşaltın', 'The chain: hold her, bail by hand', { u: -4, h: -8, hp: { all: -7 }, t: { hamdi: 5, all: 2 }, set: 'stormFought' }]),
  K('wk26b', 'deck', W(26), [
    'Fırtına vurdu. Deniz güverteyi aşıyor, ambarda su yükseliyor. Kalanlar yüzüne bakıyor: pompa mı, zincir mi? İkisine birden mazot yetmez.',
    'The storm has hit. Seas break over the deck and water is rising in the hold. Those who are left look at you: the pump or the chain? There is no fuel for both.'],
    ['Pompa: gemiyi boşaltın', 'The pump: empty the ship', { u: -8, h: -6, hp: { all: -4 }, set: 'stormFought' }],
    ['Zincir: demiri tut, kovayla boşaltın', 'The chain: hold her, bail by hand', { u: -4, h: -8, hp: { all: -7 }, t: { all: 2 }, set: 'stormFought' }]),
  K('st_storm2', 'hamdi', D(183), [
    'Fırtınanın ikinci günü. Zincir ırgattan kaçıyor. Levan kancayı kapıp başa koştu; Hamdi bir an durdu, sonra peşinden gitti ve belinden tuttu.',
    'Second day of the storm. The chain is slipping off the windlass. Levan grabbed the hook and ran forward; Hamdi stopped for a moment, then went after him and held him by the belt.'],
    ['Sen de git, ışığı tut', 'Go too, hold the light', { h: 5, hp: { hamdi: -4, levan: -4 }, r: { 'hamdi|levan': 14 }, t: { hamdi: 4, levan: 4 } }],
    ['Köprüüstünden bağır: "Geri gelin!"', 'Shout from the bridge: "Come back!"', { h: -4, r: { 'hamdi|levan': 8 }, t: { hamdi: 2, levan: 2 } }]),
  K('st_storm3', 'deck', D(184), [
    'Üçüncü gün. Kova zinciri: ambardan merdivene, merdivenden küpeşteye. Kimse saatini bilmiyor. Su artık yükselmiyor ama inmiyor da.',
    'Third day. A chain of buckets: from hold to ladder, from ladder to rail. Nobody knows the hour. The water has stopped rising, but it is not going down.'],
    ['En ağır yere sen geç', 'Take the heaviest place yourself', { h: 5, hp: { all: -3 }, t: { all: 5 } }],
    ['Sırayla ikişer saat uyuyun', 'Two hours of sleep each, in turn', { h: 1, hp: { all: 3 }, m: 2 }]),
  K('st_calm', 'yasar', D(185), [
    'Rüzgâr sabaha karşı kesildi. Gemi yan yatık ama yüzüyor. Yaşar devrilmiş mutfaktan tek sağlam çaydanlığı çıkardı: "Bardak yok. Sırayla içeceğiz."',
    'The wind dropped before dawn. The ship lies over to one side but she floats. From the wrecked galley Yaşar has saved the one good teapot: "No glasses. We drink in turn."'],
    ['İlk yudumu en gence ver', 'First sip to the youngest', { m: 12, t: { all: 3 } }],
    ['Önce herkesi say', 'Count everyone first', { m: 8, t: { all: 5 } }]),
  K('st_afloat', 'agent', D(187), [
    'Telsiz kendiliğinden açıldı. Acente başka biriyle konuşuyor, bizi duymuyor sanıyor: "Neden hâlâ yüzüyor? Üç gün fırtına yedi. Nasıl hâlâ yüzüyor?"',
    'The radio comes alive on its own. The agent is talking to someone else and does not know we hear: "Why is she still afloat? Three days of storm. How is she still afloat?"'],
    ['Sus, kaydet, saati yaz', 'Stay silent, record it, note the time', { set: 'evidence', t: { all: 4 }, m: 4 }],
    ['Mandala bas: "Çünkü biz buradayız."', 'Press the key: "Because we are here."', { set: 'evidence', m: 12, t: { all: 3 } }]),
  // ---------- Son iki hafta ----------
  K('wk27', 'radio', W(27, 'case'), [
    'ITF müfettişi: "O telsiz kaydı her şeyi değiştirdi. Sigorta armatöre ödemeyi durdurdu, hakkında soruşturma açıldı. Maaşlarınız için teminat ayrıldı. Yeni ekip yıl sonunda gemiyi devralacak."',
    'The ITF inspector: "That radio recording changed everything. The insurer has stopped the owner\'s payout and he is under investigation. Money has been set aside for your wages. A new crew takes over at the end of the year."'],
    ['Herkese müjdeyi ver', 'Give everyone the news', { set: 'wages', m: 15, t: { all: 6 } }],
    ['Para hesaba geçene kadar sus', 'Say nothing until the money is in', { set: 'wages', m: 3 }]),
  K('wk27b', 'radio', W(27, '!case'), [
    'Liman başkanlığı: "Fırtınadan sağ çıkan tek gemi sizsiniz. Yıl sonunda yeni bir ekip gelip gemiyi devralacak. Maaşlarınız için dosya ancak siz karaya çıkınca açılacak."',
    'The harbour master: "You are the only ship to come through that storm. A new crew will take over at the end of the year. A case for your wages can only open once you are ashore."'],
    ['Herkese söyle: son düzlük', 'Tell everyone: the last stretch', { m: 6, t: { all: 2 } }],
    ['Paramız ne olacak, diye bağır', 'Shout: what about our money', { t: { hamdi: 3 }, m: -2 }]),
  K('st_paid', 'deck', D(195, { need: 'wages' }), [
    'Salondaki bütün telefonlar aynı anda titredi. Kimse ilk bakan olmak istemedi. Sonra biri okudu: "Maaş ödemesi." On iki ay, kuruşu kuruşuna.',
    'Every phone in the mess buzzed at once. Nobody wanted to look first. Then someone read it out: "Wage payment." Twelve months, to the last cent.'],
    ['Herkes evini arasın', 'Everyone calls home', { m: 14, t: { all: 4 }, u: -2 }],
    ['Bir dakika sessizce oturun', 'Sit in silence for a minute', { m: 8, t: { all: 6 } }]),
  K('wk28', 'captain', W(28), [
    'Son hafta. Jurnali açtın: 196 gün. Salonda herkes sessiz. Yaşar son erzakı masaya dizdi. Bu son günleri nasıl geçireceksiniz?',
    'The last week. You open the log: 196 days. Everyone in the mess is quiet. Yaşar has laid out the last of the food. How will you spend these final days?'],
    ['Herkese ziyafet', 'A feast for everyone', { f: -6, m: 10, r: { 'deniz|hamdi': 6, 'hamdi|levan': 6, 'levan|riza': 6 } }],
    ['Disiplin bozulmasın, son ana kadar', 'Keep discipline to the last hour', { t: { hamdi: 4, riza: 3 }, m: -2 }]),
  K('st_notebook', 'captain', D(199), [
    'Yarın eve dönüyoruz. Jurnalin son sayfası boş. Gemiye ne oldu diye soran biri bu sayfayı okuyacak.',
    'Tomorrow we go home. The last page of the log is empty. Whoever asks what happened to this ship will read this page.'],
    ['Herkesin adını yaz', 'Write everyone\'s name', { t: { all: 5 }, m: 6 }],
    ['"Bizi terk ettiler. Biz gemiyi terk etmedik."', '"They abandoned us. We did not abandon her."', { m: 8, t: { all: 3 } }])
];
