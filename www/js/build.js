// Derleme ayarları. Mağaza sürümünden önce (Faz 7) live: true yapılır ve gerçek kimlikler girilir.
// Buradaki değerler gizli değildir: AdMob birim kimlikleri ve Firebase web yapılandırması uygulamanın içinde zaten görünür.
export const BUILD = {
  live: false,                 // false: TestFlight/geliştirme (test reklamları, test kilidi açma düğmesi)
  adUnits: null,               // { interstitial: 'ca-app-pub-…/…', rewarded: 'ca-app-pub-…/…' }
  firebase: null               // { apiKey: '…', projectId: '…' } — sonlar istatistiği ve kaptanlar listesi
};
