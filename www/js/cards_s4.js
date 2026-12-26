// 4. evre (141–200. gün): kış. Soğuk, kısa günler, Levan'ın itirafından sonra yeniden kurulan güven ve büyük fırtına.
// Ana hikâyenin kartları cards_story.js dosyasında; buradakiler aralarını dolduran günlük hayat.
import { K } from './cards_s1.js';
const S4 = { minDay: 141, maxDay: 199 }, S3 = { minDay: 100, maxDay: 140 };
const D = (n, extra = {}) => ({ onDay: n, chainOnly: true, ...extra });

export const CARDS_S4 = [
  // ---------- tarihli olaylar ----------
  K('dd_121', 'deniz', D(121), [
    'Deniz takvimin eylül yaprağını kopardı, arkasına küçük bir ev çizdi. "Kaptan, evimin merdiveni kaç basamaktı, unuttum."',
    'Deniz tore September off the calendar and drew a small house on the back. "Captain, I have forgotten how many steps our stairs had."'],
    ['"Annenle konuş, saysın"', '"Call your mother, let her count"', { c: -2, mo: { deniz: 8 }, t: { deniz: 3 } }],
    ['Sen de kendi evini çiz', 'Draw your own house too', { m: 4, t: { deniz: 4 } }]),
  K('dd_124', 'tarik', D(124), [
    'Tarık düğün takımını sandığından çıkarıp giydi. İki beden bol geliyor. "Zeynep beni tanımaz artık" deyip güldü, sonra gülmedi.',
    'Tarık took his wedding suit out of the chest and put it on. It hangs two sizes loose. "Zeynep won\'t know me," he laughed, and then he wasn\'t laughing.'],
    ['Yaşar takımı daraltsın', 'Yaşar will take it in', { mo: { tarik: 7 }, r: { 'tarik|yasar': 6 } }],
    ['"Kilo gelir, sen dön yeter"', '"Weight comes back. Just get home."', { t: { tarik: 5 }, mo: { tarik: 3 } }]),
  K('dd_128', 'riza', D(128), [
    'Rıza her somunu tek tek sayıyor, eksik parçayı arıyor. Beş saattir makine dairesinde. "Benim makinemden kimse bir şey alamaz kaptan. Kimse."',
    'Rıza is counting every nut, looking for the missing part. Five hours in the engine room now. "Nobody takes anything from my engine, captain. Nobody."'],
    ['Yanında say', 'Count beside him', { t: { riza: 6 }, mo: { riza: 4 } }],
    ['Zorla yukarı çıkar', 'Make him come up', { hp: { riza: 5 }, t: { riza: -3 } }]),
  K('dd_131', 'nehir', D(131), [
    'Nehir\'in kızı Ada telsizde ilk kez kendi başına okudu: "Anne, gemi." Nehir mandalı bıraktı, bir süre konuşamadı.',
    'Nehir\'s daughter Ada read by herself for the first time, over the radio: "Mum, ship." Nehir let go of the key and could not speak for a while.'],
    ['Köprüüstünü ona bırak', 'Leave her the bridge', { mo: { nehir: 9 }, t: { nehir: 4 } }],
    ['Ada\'ya herkes selam söylesin', 'Everyone says hello to Ada', { m: 6, mo: { nehir: 5 } }]),
  K('dd_143', 'hamdi', D(143), [
    'Hamdi tahtaya günü yazmayı bıraktı. "Sayınca uzuyor" diyor. Kimse kaçıncı gün olduğunu sormuyor.',
    'Hamdi has stopped writing the day on the board. "It gets longer when you count," he says. Nobody asks what day it is.'],
    ['Tahtaya bugünün yemeğini yaz', 'Write today\'s meal on it instead', { m: 5, r: { 'hamdi|yasar': 4 } }],
    ['Günü her sabah sen yaz', 'Write the day yourself each morning', { t: { hamdi: 3, all: 1 } }]),
  K('dd_145', 'levan', D(145), [
    'Levan herkesin çamaşırını yıkamış, ayakkabısını boyamış, kapıların önüne dizmiş. Hiç konuşmuyor.',
    'Levan has washed everyone\'s clothes, polished their shoes and lined them up at the doors. He says nothing.'],
    ['"Borcunu böyle ödeyemezsin. Otur, çay iç."', '"You can\'t pay it off like this. Sit, have tea."', { t: { levan: 7 }, mo: { levan: 7 } }],
    ['Teşekkür et, geç', 'Thank him and move on', { t: { levan: 2 }, m: 3 }]),
  K('dd_149', 'yasar', D(149), [
    'Yaşar iki elini kör ocağın üstünde ısıtıyor, ocak yanmıyor. "Alışkanlık" dedi. Mutfakta nefesi görünüyor.',
    'Yaşar is warming both hands over the stove, and the stove is off. "Habit," he says. You can see his breath in the galley.'],
    ['Ocağı yarım saat yak', 'Light it for half an hour', { u: -2, mo: { yasar: 6 }, hp: { yasar: 4 } }],
    ['Eldivenini ver', 'Give him your gloves', { t: { yasar: 7 } }]),
  K('dd_152', 'deck', D(152), [
    'İskele fenerinin camında bir serçe donmak üzere. Üç kişi aynı anda ona uzandı, kimse avucunu kapatmaya cesaret edemedi.',
    'On the glass of the port light a sparrow is close to freezing. Three hands reached for it at once, and nobody dared to close their palm.'],
    ['Salona alın, ekmek ufalayın', 'Bring it in, crumble some bread', { m: 6 }],
    ['Fenerin üstüne bir bez örtün', 'Put a cloth around the light', { m: 3, u: -1 }]),
  K('dd_156', 'riza', D(156), [
    'Rıza makine dairesinde Levan\'a klapenin nasıl söküldüğünü değil, nasıl takıldığını anlatıyor. Üçüncü kez. Levan her seferinde dinliyor.',
    'In the engine room Rıza is showing Levan how the flap goes in, not how it comes out. For the third time. Levan listens every time.'],
    ['Sessizce geri çık', 'Back out quietly', { r: { 'levan|riza': 9 } }],
    ['Yanlarına otur', 'Sit down with them', { r: { 'levan|riza': 5 }, t: { riza: 3, levan: 3 } }]),
  K('dd_159', 'deniz', D(159), [
    'Deniz tıraş olurken aynaya bakıp kendini tanımadı. "Kaptan, ben kaç yaşındayım?" diye sordu. Şaka yapmıyordu.',
    'Deniz looked in the mirror while shaving and did not know himself. "Captain, how old am I?" he asked. He was not joking.'],
    ['"Yirmi dört. Bana doğum gününü anlat."', '"Twenty-four. Tell me about your birthday."', { mo: { deniz: 6 }, t: { deniz: 5 } }],
    ['Bugün yalnız bırakmayın', 'Nobody leaves him alone today', { mo: { deniz: 4 }, r: { 'deniz|nehir': 5 } }]),
  K('dd_163', 'hamdi', D(163), [
    'Hamdi\'nin elleri soğuktan yarılmış, halatta kan izi var. "Bir şey yok" diyor ve halatı bırakmıyor.',
    'Hamdi\'s hands have split from the cold and there is blood on the rope. "It\'s nothing," he says, and does not let go of it.'],
    ['Halatı elinden al', 'Take the rope from his hands', { hp: { hamdi: 7 }, t: { hamdi: 3 } }],
    ['Yaşar\'ın yağından sür, devam', 'Rub in some cooking oil, carry on', { hp: { hamdi: 2 }, h: 2, f: -1 }]),
  K('dd_166', 'nehir', D(166), [
    'Nehir haritada demir yerini gösterdi: "En yakın kayalık yedi yüz metre. Bizi buraya bilerek koymuşlar kaptan. Rüzgârın bizi nereye atacağını hesaplamışlar."',
    'Nehir shows our position on the chart: "The nearest rocks are seven hundred metres off. They put us here on purpose, captain. They worked out where the wind would throw us."'],
    ['İkinci demiri hazırlayın', 'Get the second anchor ready', { h: 7, hp: { hamdi: -3, tarik: -3 }, t: { nehir: 4 } }],
    ['Haritayı jurnale ekle', 'Put the chart in the log', { t: { nehir: 6 }, m: -2 }]),
  K('dd_170', 'deck', D(170, { full: true }), [
    'Kahvaltıda sekiz bardak var ama kimse ilk yudumu almıyor. Sonunda biri "Günaydın" dedi. Altı gündür kimsenin söylemediği bir kelimeydi.',
    'Eight glasses at breakfast and nobody takes the first sip. At last someone says "Good morning." Nobody had said it for six days.'],
    ['Tek tek herkese "günaydın" de', 'Say it to each of them by name', { m: 7, t: { all: 2 } }],
    ['Gülümse, çayını iç', 'Smile, drink your tea', { m: 4 }]),
  K('dd_173', 'tarik', D(173), [
    'Tarık salonda "düğün provası" ilan etti. Zeynep\'in yerine kepçe duruyor, Hamdi nikâh memuru. Herkes aylardır ilk kez kahkaha atıyor.',
    'Tarık has called a "wedding rehearsal" in the mess. A ladle stands in for Zeynep and Hamdi is the registrar. Everyone laughs out loud for the first time in months.'],
    ['Şahit ol', 'Be the witness', { m: 10, r: { 'hamdi|tarik': 6 }, t: { tarik: 4 } }],
    ['Kepçeye çeyrek altın tak', 'Pin a gold coin on the ladle', { m: 8, c: -1, mo: { tarik: 5 } }]),
  K('dd_178', 'riza', D(178), [
    'Rıza ana makineye son bir kez baktı: "Bizi yürütemez ama pompayı çevirir. Fırtınada iki pompa bir pompadan iyidir."',
    'Rıza takes one last look at the main engine: "She can\'t move us, but she can turn a pump. In a storm two pumps are better than one."'],
    ['Bağla, ne lazımsa al', 'Do it, take whatever you need', { h: 8, u: -3, t: { riza: 5 } }],
    ['Mazotu fırtınaya sakla', 'Save the diesel for the storm', { u: 2, t: { riza: -3 } }]),
  K('dd_191', 'levan', D(191), [
    'Levan\'ın annesi aradı. Ameliyat iyi geçmiş, yürüyormuş. Levan telefonu Hamdi\'ye uzattı: "Seninle konuşmak istiyor. Beni tuttuğunu anlattım."',
    'Levan\'s mother called. The operation went well, she is walking. Levan held the phone out to Hamdi: "She wants to talk to you. I told her you held on to me."'],
    ['Hepiniz konuşun', 'All of you talk to her', { m: 8, r: { 'hamdi|levan': 8 } }],
    ['İkisini yalnız bırak', 'Leave the two of them alone', { r: { 'hamdi|levan': 12 }, mo: { levan: 6, hamdi: 4 } }]),
  K('dd_193', 'nehir', D(193), [
    'Nehir seyir defterinin temiz bir kopyasını çıkarmış. "Aslı müfettişe gidecek. Bu bizde kalsın. Ada büyüyünce sorarsa okurum."',
    'Nehir has made a clean copy of the log. "The original goes to the inspector. This one stays with us. If Ada asks when she is older, I will read it to her."'],
    ['İlk sayfasını imzala', 'Sign the first page', { t: { nehir: 7 }, m: 3 }],
    ['Herkes bir satır eklesin', 'Everyone adds a line', { m: 7, t: { all: 2 } }]),
  // ---------- 100–140. gün: şüphe ----------
  K('s3_sound', 'tarik', S3, [
    'Tarık iskandil ipini kaldırdı: "Ambarda dün on dört santimdi, bugün on dokuz. Şaka yapmıyorum kaptan. Yapsam daha komik olurdu."',
    'Tarık holds up the sounding line: "Fourteen centimetres in the hold yesterday, nineteen today. I am not joking, captain. If I were, it would be funnier."'],
    ['Günde üç ölçüm, üç kez bas', 'Three soundings, pump three times', { h: 5, u: -3, t: { tarik: 3 } }],
    ['Sabah bakarız', 'We\'ll look in the morning', { h: -4, t: { tarik: -3 } }]),
  K('s3_alibi', 'deniz', S3, [
    'Deniz nöbet çizelgesini açtı: "O gece makine dairesinde kim vardı, buradan çıkar." Bir sayfa eksik. Yırtılmış.',
    'Deniz opens the watch book: "We can find out who was in the engine room that night." One page is missing. Torn out.'],
    ['Eksik sayfayı herkese göster', 'Show everyone the missing page', { t: { all: 2 }, m: -5 }],
    ['Bunu yalnız ikiniz bilin', 'Keep it between the two of you', { t: { deniz: 5 }, set: 'hidPage' }]),
  K('s3_lockdoor', 'hamdi', S3, [
    'Hamdi kamarasının kapısını içeriden kilitlemeye başladı. Bugün Yaşar\'ın da kilitlediğini duydun. Gemide ilk kez kilit sesi var.',
    'Hamdi has started locking his cabin door from inside. Today you heard Yaşar lock his too. For the first time there is the sound of locks on this ship.'],
    ['Kendi kapını ardına kadar aç', 'Leave your own door wide open', { t: { all: 4 }, hp: {}, m: 1 }],
    ['Kilitler toplansın', 'Collect the keys', { t: { hamdi: -5, yasar: -2 }, m: 2 }]),
  K('s3_ownercar', 'deniz', S3, [
    'Deniz telefonda bir fotoğraf buldu: armatör yeni teknesinin önünde gülümsüyor. Tarih geçen hafta. Fotoğraf elden ele dolaşıyor.',
    'Deniz has found a photo on his phone: the owner smiling in front of his new yacht. Dated last week. The phone goes from hand to hand.'],
    ['Jurnale yapıştır', 'Put it in the log', { m: -3, t: { all: 4 } }],
    ['Sil, zehir gibi', 'Delete it, it\'s poison', { m: 1, t: { deniz: -3 } }]),
  K('s3_rain_buckets', 'levan', S3, [
    'Levan bütün kovaları güverteye dizmiş, sonra ambara inip su taşımış, kimse istememişti. "Bir şey yapmam lazım" diyor, "durunca düşünüyorum."',
    'Levan lined all the buckets up on deck, then went below and carried water out, though nobody asked. "I have to do something," he says. "When I stop, I think."'],
    ['"Ne düşünüyorsun?" diye sor', 'Ask: "Think about what?"', { t: { levan: 5 }, mo: { levan: -2 } }],
    ['Birlikte taşıyın', 'Carry it with him', { h: 3, mo: { levan: 5 }, hp: { levan: -2 } }]),
  K('s3_debt', 'yasar', S3, [
    'Yaşar cebinden bir liste çıkardı: evde kime ne kadar borç var, hepsi yazılı. "On bir kişi kaptan. On ikincisi bakkal, o da eski arkadaşım."',
    'Yaşar takes a list from his pocket: who is owed what back home. "Eleven people, captain. The twelfth is the grocer, and he is an old friend."'],
    ['Alacak maaşı yanına yaz', 'Write his unpaid wages beside it', { mo: { yasar: 6 }, t: { yasar: 3 } }],
    ['Kasadan bir kısmını gönder', 'Send some from the ship\'s cash', { c: -6, t: { yasar: 8 }, mo: { yasar: 5 } }]),
  // ---------- 141–199. gün: kış ----------
  K('s4_stove', 'riza', S4, [
    'Rıza salondaki ocağı odun yakacak hale getirmiş. "Paletleri kırıp yakarız kaptan. Mazot jeneratöre kalır."',
    'Rıza has changed the galley range so it burns wood. "We break up the pallets and burn them, captain. The diesel stays for the generator."'],
    ['Yakın, herkes salonda yatsın', 'Light it, everyone sleeps in the mess', { hp: { all: 5 }, m: 5, u: 2 }],
    ['Yangın çıkar, önce dene', 'It could start a fire, test it first', { hp: { all: 2 }, t: { riza: 2 } }]),
  K('s4_short_days', 'yasar', S4, [
    'Güneş dörtte batıyor. Yaşar akşam yemeğini erkene aldı: "Karanlıkta oturmaktansa sofrada otursunlar."',
    'The sun sets at four. Yaşar has moved dinner earlier: "Better they sit at a table than sit in the dark."'],
    ['Yemekten sonra hikâye saati', 'Stories after dinner', { m: 7, u: -1 }],
    ['Erken yatın, mazot kalsın', 'Early to bed, save the diesel', { u: 3, m: -1 }]),
  K('s4_blanket', 'nehir', { ...S4, full: true }, [
    'Nehir battaniyeleri saydı: yedi. Biz sekiz kişiyiz. Kimse eksik olanın kendisi olduğunu söylemiyor.',
    'Nehir counted the blankets: seven. There are eight of us. Nobody will say who is going without.'],
    ['Kendininkini ver, sus', 'Give yours away, say nothing', { hp: { all: 3 }, t: { nehir: 5 } }],
    ['Eski yelken bezinden bir tane dikin', 'Sew one from old canvas', { m: 3, hp: { all: 1 } }]),
  K('s4_cough', 'tarik', S4, [
    'Tarık günlerdir öksürüyor ve her öksürükten sonra bir şaka yapıyor. Bugün şaka yapmadı.',
    'Tarık has been coughing for days, with a joke after every cough. Today there was no joke.'],
    ['Yatağa, son ilacı ona ver', 'To bed, give him the last medicine', { hp: { tarik: 12 }, t: { tarik: 3 }, set: 'usedMeds' }],
    ['Nehir yanında kalsın', 'Nehir stays with him', { hp: { tarik: 6 }, r: { 'nehir|tarik': 6 } }]),
  K('s4_icebucket', 'levan', S4, [
    'Tatlı su kovasının üstü buz tutmuş. Levan bir parça kırıp ağzına attı: "Batum\'da çocukken böyle yapardık." Hamdi de bir parça istedi.',
    'The fresh-water bucket has a skin of ice. Levan breaks off a piece and puts it in his mouth: "We did this as children in Batumi." Hamdi asked for a piece too.'],
    ['Sen de al', 'Take one too', { m: 4, r: { 'hamdi|levan': 5 } }],
    ['Kovaları içeri alın', 'Bring the buckets inside', { w: 4, m: 1 }]),
  K('s4_song', 'hamdi', S4, [
    'Hamdi, Levan\'ın Gürcüce şarkısını ıslıkla çalıyor. Farkında değil. Levan küpeştede durdu, dinliyor.',
    'Hamdi is whistling Levan\'s Georgian song. He has not noticed. Levan has stopped at the rail to listen.'],
    ['Bir şey söyleme', 'Say nothing', { r: { 'hamdi|levan': 7 }, m: 2 }],
    ['Islıkla eşlik et', 'Whistle along', { m: 5, r: { 'hamdi|levan': 4 } }]),
  K('s4_shipvisit', 'radio', S4, [
    'Yakından geçen bir gemi hız kesti. Mürettebatı küpeşteye dizilip selam durdu. Kaptanları telsizde: "Sizi bütün limanlarda konuşuyorlar."',
    'A passing ship has slowed down. Her crew line the rail and salute. Their captain on the radio: "They talk about you in every port."'],
    ['Düdükle karşılık verin', 'Answer with the horn', { m: 9, u: -1 }],
    ['"Fazla mazotunuz var mı?"', '"Any diesel to spare?"', { u: 12, m: 4 }]),
  K('s4_fishless', 'levan', S4, [
    'Balık derine indi. Levan sabahtan beri tek bir şey tutamadı ama olta başından kalkmıyor.',
    'The fish have gone deep. Levan has caught nothing since morning and will not leave the line.'],
    ['Daha uzun misina verin', 'Give him more line', { f: 4, fKind: 'fish', hp: { levan: -3 } }],
    ['Sıcak çay götür, içeri al', 'Bring him tea, bring him in', { t: { levan: 5 }, hp: { levan: 3 } }]),
  K('s4_wire', 'deniz', S4, [
    'Deniz telsizin anteninde buz buldu; bu yüzden üç gündür kimseyi duymuyormuşuz. Direğe tırmanmak istiyor.',
    'Deniz found ice on the radio aerial; that is why we heard nobody for three days. He wants to climb the mast.'],
    ['Emniyet kemeriyle çıksın', 'With a safety harness, yes', { hp: { deniz: -3 }, t: { deniz: 6 }, m: 4 }],
    ['Rüzgâr dinsin, bekle', 'Wait for the wind to drop', { m: -3, t: { deniz: -1 } }]),
  K('s4_bread', 'yasar', S4, [
    'Yaşar son mayayla ekmek yaptı. Koku kamaralara kadar gitti; herkes çağırılmadan mutfağın kapısına geldi.',
    'Yaşar has baked bread with the last of the yeast. The smell reached the cabins; everyone came to the galley door without being called.'],
    ['Sıcak sıcak bölüşün', 'Break it while it\'s hot', { f: -2, m: 9 }],
    ['Yarısını yarına sakla', 'Keep half for tomorrow', { f: -1, m: 5 }]),
  K('s4_trust', 'riza', S4, [
    'Rıza kapıyı kapattı: "Kaptan, Levan\'ı makineye alayım diyorum. Bir adam bir hatadan ibaret değil. Sen ne dersin?"',
    'Rıza closes the door: "Captain, I want Levan in the engine room with me. A man is more than one mistake. What do you say?"'],
    ['"Senin makinen, senin kararın"', '"Your engine, your call"', { t: { riza: 6, levan: 5 }, r: { 'levan|riza': 6 } }],
    ['"Henüz değil"', '"Not yet"', { t: { riza: -3, levan: -4 } }]),
  K('s4_pallet', 'hamdi', S4, [
    'Ocağa atacak tahta bitiyor. Hamdi gözünü iskele tahtalarına dikti: "Bunları yakalım mı kaptan? Boyaya çıkacak hâlimiz kalmadı zaten."',
    'We are running out of wood for the galley fire. Hamdi has his eye on the staging planks: "Shall we burn these, captain? Nobody has the strength to paint anyway."'],
    ['Yakın', 'Burn them', { hp: { all: 4 }, m: -2 }],
    ['Kalsın: üst üste giyinin', 'Keep them: wear more layers', { hp: { all: -2 }, h: 1 }]),
  K('s4_mirror', 'captain', S4, [
    'Kendi sesini duydun: kamaranda, yalnızken, birine emir veriyordun. Karşında kimse yoktu.',
    'You heard your own voice: alone in your cabin, giving someone an order. There was nobody there.'],
    ['Salona in, insan içine karış', 'Go down to the mess, be with people', { m: 4, t: { all: 2 } }],
    ['Nehir\'e anlat', 'Tell Nehir', { t: { nehir: 7 }, m: 1 }]),
  K('s4_newyear', 'tarik', { minDay: 186, maxDay: 199 }, [
    'Tarık boş konserve kutularından bir yılbaşı ağacı yapmış. Tepesinde makine dairesinden bir somun parlıyor.',
    'Tarık has built a New Year tree from empty cans. A nut from the engine room shines at the top.'],
    ['Işıklarını yakın', 'Light it up', { u: -1, m: 9 }],
    ['Altına herkes bir hediye koysun', 'Everyone puts a gift under it', { m: 7, t: { all: 2 } }]),
  K('s4_afterstorm', 'riza', { minDay: 186, maxDay: 198 }, [
    'Rıza fırtınadan kalan yaraları sayıyor: üç postada çatlak, iki lomboz kırık. "Bu gemi bizi taşıdı kaptan. Şimdi sıra bizde."',
    'Rıza counts what the storm left: three cracked frames, two broken portholes. "This ship carried us, captain. Now it is our turn."'],
    ['Hep birlikte onarın', 'Repair her together', { h: 10, hp: { all: -2 }, m: 3 }],
    ['Yalnız su alan yerleri kapatın', 'Only plug what leaks', { h: 5 }]),
  // ---------- gece ----------
  K('s4n_ice', 'deck', { ...S4, night: true }, [
    'Gece güverte cam gibi buz. Nöbetteki Tarık küpeşteye tutunarak yürüyor.',
    'At night the deck is a sheet of ice. Tarık, on watch, walks holding on to the rail.'],
    ['Nöbeti köprüüstünden tutsun', 'Keep the watch from the bridge', { t: { tarik: 4 }, h: -2 }],
    ['Kül serpin, devam', 'Scatter ash, carry on', { h: 1, hp: { tarik: -2 } }]),
  K('s4n_pump', 'deck', { ...S4, maxDay: 180, night: true }, [
    'Gece üçte pompa sesi kesildi. Aşağıda Rıza ile Levan yan yana, elle basıyorlar; ikisi de konuşmuyor.',
    'At three in the morning the pump falls silent. Below, Rıza and Levan are side by side pumping by hand, neither of them speaking.'],
    ['Üçüncü kol sen ol', 'Be the third pair of arms', { h: 4, t: { riza: 4, levan: 4 } }],
    ['Uyuyan ikisini uyandır, değişsinler', 'Wake two others to take over', { h: 3, hp: { riza: 2, levan: 2 }, m: -1 }]),
  K('s4n_stars', 'nehir', { ...S4, night: true }, [
    'Hava dondurucu ama gökyüzü tertemiz. Nehir köprü kanadında: "Ada\'nın odasından da bu yıldız görünüyor. Aynı saatte bakıyoruz."',
    'It is freezing but the sky is clear. Nehir is on the bridge wing: "You can see this star from Ada\'s room. We look at it at the same hour."'],
    ['Sen de bak', 'Look at it too', { t: { nehir: 5 }, mo: { nehir: 4 } }],
    ['Paltonu omzuna bırak', 'Put your coat on her shoulders', { t: { nehir: 4 }, hp: { nehir: 3 } }]),
  K('s4n_mess', 'yasar', { ...S4, night: true }, [
    'Saat bir buçuk, çay hâlâ sıcak. Yaşar masadan kalkmıyor: "Nöbetteki üşüyüp gelir. Bir kişi beklemeli kaptan. Hep bir kişi beklemeli."',
    'Half past one and the tea is still hot. Yaşar will not leave the table: "The watch will come in cold. One person has to wait up, captain. Somebody always has to."'],
    ['"Bu gece ben beklerim"', '"Tonight I will"', { t: { yasar: 7 }, hp: { yasar: 3 } }],
    ['Bir çay daha koy, birlikte bekleyin', 'Another tea, wait together', { t: { yasar: 5 }, m: 2 }]),
  K('s4n_boatlights', 'deck', { minDay: 142, maxDay: 179, night: true }, [
    'Işıkları sönük bir bot geminin etrafında iki tur attı, su hattımıza fener tuttu ve gitti. Ne kadar battığımıza bakıyorlardı.',
    'A boat with no lights circled the ship twice, shone a torch along our waterline and left. They were checking how low we sit.'],
    ['Saatini ve yönünü jurnale yaz', 'Log the time and heading', { t: { all: 3 }, m: -2 }],
    ['Projektörü üstlerine tut', 'Turn the searchlight on them', { u: -2, m: 4 }])
];
