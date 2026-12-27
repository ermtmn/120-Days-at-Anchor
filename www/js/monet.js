// Gelir: yalnız Tam Sürüm (StoreKit 2, @capgo/native-purchases). Oyunda hiç reklam yok.
//  - İlk 30 gün ücretsiz. Tam Sürüm ($3,99, tek sefer) 31–200. günleri açar.
//  - Yardımlar herkese ücretsiz: erzak teknesi (günde 1), işi hızlandır (günde 1), kötü sondan bir gün geri dön (oyun başına 1).
import { BUILD } from './build.js';

export const FULL_ID = 'com.azaleasan.demirde.full';
export const FALLBACK_PRICE = '$3.99';
export const FREE_DAYS = 30;

const NATIVE = !!window.Capacitor?.isNativePlatform?.();
const plug = name => { try { return NATIVE ? window.Capacitor.registerPlugin(name) : null; } catch (e) { return null; } };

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
