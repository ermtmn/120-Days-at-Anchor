// Derleme ayarları. Mağaza sürümünden önce (Faz 7) live: true yapılır ve gerçek kimlikler girilir.
// Buradaki değerler gizli değildir: Firebase web yapılandırması uygulamanın içinde zaten görünür.
export const BUILD = {
  live: false,                 // false: TestFlight/geliştirme (test kilidi açma düğmesi)
  firebase: null               // { apiKey: '…', projectId: '…' } — sonlar istatistiği ve kaptanlar listesi
};
