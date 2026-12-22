// Gelir: Tam Sürüm (StoreKit 2, @capgo/native-purchases) ve reklamlar (Google AdMob, @capacitor-community/admob).
// ShipMaze'in Faz 6 servislerinden uyarlandı (UMP izin formu → ATT → SDK → reklam yükle).
//
// Kurallar (Faz 0 planı):
//  - İlk 30 gün ücretsiz. Tam Sürüm ($3,99, tek sefer) 31–120. günleri açar ve geçiş reklamlarını kaldırır.
//  - Ödüllü reklamlar isteğe bağlıdır: erzak teknesi (günde 1), kararı geri al (oyun başına 3),
//    devam et (kötü sondan bir gün geri, oyun başına 1), işi hızlandır (iş başına 1).
//    Tam Sürüm sahipleri bu ödülleri reklam izlemeden alır.
//  - Geçiş reklamı yalnız ücretsiz bölümde, en fazla 3 günde bir, ilk 3 gün (rehber) hiç yok.
import { BUILD } from './build.js';

export const FULL_ID = 'com.azaleasan.demirde.full';
export const FALLBACK_PRICE = '$3.99';
export const FREE_DAYS = 30;

const NATIVE = !!window.Capacitor?.isNativePlatform?.();
const plug = name => { try { return NATIVE ? window.Capacitor.registerPlugin(name) : null; } catch (e) { return null; } };

// Canlı reklam birimleri yalnız mağaza sürümünde (BUILD.live). TestFlight ve geliştirmede Google'ın herkese açık
// test birimleri kullanılır (geçersiz trafik cezası riski yok).
const TEST_UNITS = { interstitial: 'ca-app-pub-3940256099942544/4411468910', rewarded: 'ca-app-pub-3940256099942544/1712485313' };
const UNITS = BUILD.live && BUILD.adUnits?.rewarded ? BUILD.adUnits : TEST_UNITS;

// ---------- Hak (satın alındı mı) ----------
const KEY = 'anchor120.full';
let full = false;
try { full = localStorage.getItem(KEY) === '1'; } catch (e) {}
export const isFull = () => full;
function setFull(v) { full = !!v; try { localStorage.setItem(KEY, full ? '1' : '0'); } catch (e) {} }

// ---------- Mağaza ----------
const NP = plug('NativePurchases');
export async function price() {
  if (!NP) return FALLBACK_PRICE;
  try { const r = await NP.getProduct({ productIdentifier: FULL_ID, productType: 'inapp' }); return r?.product?.priceString || null; } catch (e) { return null; }
}
// 'purchased' | 'cancelled' | 'failed' | 'unavailable'
export async function buy(fakeConfirm) {
  if (!NP) { const ok = await fakeConfirm(); if (ok) setFull(true); return ok ? 'purchased' : 'cancelled'; }
  const p = await price(); if (!p) return 'unavailable';
  try {
    const tx = await NP.purchaseProduct({ productIdentifier: FULL_ID, productType: 'inapp', quantity: 1 });
    if (tx?.productIdentifier === FULL_ID && !tx.revocationDate) { setFull(true); return 'purchased'; }
    return 'failed';
  } catch (e) {
    const msg = String(e?.message || e?.code || e).toLowerCase();
    return /cancel|iptal/.test(msg) ? 'cancelled' : 'failed';
  }
}
async function owned() {
  const r = await NP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
  return (r?.purchases || []).some(p => p.productIdentifier === FULL_ID && !p.revocationDate);
}
export async function restore() {
  if (!NP) return full;
  try { await NP.restorePurchases().catch(() => {}); const o = await owned(); if (o) setFull(true); return o; } catch (e) { return false; }
}
// Açılışta sessiz kontrol (başka cihazdan / yeniden kurulumdan). Satın alınmış hak geri alınmaz.
export async function check() { if (!NP) return full; try { if (await owned()) setFull(true); } catch (e) {} return full; }
// Yalnız TestFlight/geliştirme: mağaza ürünü yokken (Ücretli Uygulamalar Sözleşmesi bekleniyor) akışı denemek için
export const canTestUnlock = () => !BUILD.live;
export function testUnlock() { if (canTestUnlock()) setFull(true); }
export function testLock() { if (canTestUnlock()) setFull(false); }

// ---------- Reklamlar ----------
const AM = plug('AdMob');
let ready = null, interLoaded = false, rewLoaded = false, privacyRequired = false;
export function startAds() { return (ready ??= initAds()); }
async function initAds() {
  if (!AM) return true;   // web: sahte reklam
  try {
    let info = await AM.requestConsentInfo();
    if (info.status === 'REQUIRED' && info.isConsentFormAvailable) info = await AM.showConsentForm();
    privacyRequired = String(info.privacyOptionsRequirementStatus) === 'REQUIRED';
    const att = await AM.trackingAuthorizationStatus();
    if (att.status === 'notDetermined') await AM.requestTrackingAuthorization();
    if (!info.canRequestAds) return false;
    await AM.initialize({ maxAdContentRating: 'ParentalGuidance' });
    preload();
    return true;
  } catch (e) { return false; }
}
async function preload() {
  if (!AM) return;
  if (!interLoaded && !full) { try { await AM.prepareInterstitial({ adId: UNITS.interstitial }); interLoaded = true; } catch (e) {} }
  if (!rewLoaded) { try { await AM.prepareRewardVideoAd({ adId: UNITS.rewarded }); rewLoaded = true; } catch (e) {} }
}
export async function privacyOptions() {
  await startAds(); if (!AM || !privacyRequired) return false;
  try { await AM.showPrivacyOptionsForm(); return true; } catch (e) { return false; }
}
function listenOnce(events, onEvent) {
  const hs = events.map(([ev, fn]) => AM.addListener(ev, fn));
  return () => hs.forEach(h => Promise.resolve(h).then(x => x?.remove?.()));
}
// Web'de sahte reklam: birkaç saniyelik bir kart
let fakeAd = null;
export function setFakeAd(fn) { fakeAd = fn; }

// Ödüllü reklam: 'rewarded' | 'dismissed' | 'unavailable'. Tam Sürüm sahibine reklam gösterilmez, ödül doğrudan verilir.
export async function rewarded() {
  if (full) return 'rewarded';
  if (!AM) return fakeAd ? fakeAd('rewarded') : 'rewarded';
  if (!(await startAds()) || !rewLoaded) { preload(); return 'unavailable'; }
  rewLoaded = false;
  return new Promise(resolve => {
    let earned = false, off = null;
    const done = r => { off && off(); preload(); resolve(r); };
    off = listenOnce([
      ['onRewardedVideoAdReward', () => { earned = true; }],
      ['onRewardedVideoAdDismissed', () => done(earned ? 'rewarded' : 'dismissed')],
      ['onRewardedVideoAdFailedToShow', () => done('unavailable')]
    ]);
    AM.showRewardVideoAd().catch(() => done('unavailable'));
  });
}
// Geçiş reklamı (yalnız ücretsiz bölüm)
export async function interstitial() {
  if (full) return false;
  if (!AM) return fakeAd ? (await fakeAd('interstitial')) !== 'unavailable' : false;
  if (!(await startAds()) || !interLoaded) { preload(); return false; }
  interLoaded = false;
  return new Promise(resolve => {
    let off = null;
    const done = r => { off && off(); preload(); resolve(r); };
    off = listenOnce([['interstitialAdDismissed', () => done(true)], ['interstitialAdFailedToShow', () => done(false)]]);
    AM.showInterstitial().catch(() => done(false));
  });
}
