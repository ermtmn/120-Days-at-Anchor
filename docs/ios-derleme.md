# iOS derlemesi ve TestFlight

Oyun Capacitor ile iOS uygulamasına çevrilir. Derleme GitHub Actions'ta, GitHub'ın Mac sunucusunda yapılır (`.github/workflows/mobile.yml`). **Mac gerekmez.** Android şimdilik yok.

- Uygulama kimliği (Bundle ID): `com.azaleasan.demirde`
- Ana ekrandaki ad: **120 Days**
- Mağaza adı: **120 Days at Anchor**
- Sürüm: `package.json` sürümü; derleme numarası: GitHub çalışma numarası
- Ekran: yalnızca dikey, durum çubuğu gizli

## 1. Bundle ID ve App Store Connect kaydı (bir kez)

1. https://developer.apple.com/account/resources/identifiers → **+** → **App IDs** → **App** → Continue
2. Description: `120 Days at Anchor` · Bundle ID: **Explicit** → `com.azaleasan.demirde` → Continue → Register
3. https://appstoreconnect.apple.com → **Apps** → **+** → **New App**
4. Platforms: **iOS** · Name: `120 Days at Anchor` · Primary Language: **English (U.S.)** · Bundle ID: `com.azaleasan.demirde` · SKU: `demirde` · User Access: **Full Access** → Create

## 2. GitHub secret'ları (bir kez)

ShipMaze'de kullandığın App Store Connect API anahtarı bu depo için de geçerli. GitHub secret'ları depolar arasında kopyalanamaz, değerleri bu depoya tekrar girmen gerekir.

GitHub → `ermtmn/120-Days-at-Anchor` → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:

| Ad | Değer |
| --- | --- |
| `APPSTORE_API_KEY_ID` | Key ID |
| `APPSTORE_ISSUER_ID` | Issuer ID |
| `APPSTORE_API_KEY_P8` | .p8 dosyasının tüm metni (`-----BEGIN PRIVATE KEY-----` satırları dahil) |
| `APPLE_TEAM_ID` | Team ID (10 karakter) |

.p8 dosyası elinde yoksa: App Store Connect → **Users and Access** → **Integrations** → **App Store Connect API** → **Team Keys** → **+** ile yeni anahtar oluştur (Access: **Admin**). Bu bilgiler gizlidir; depoya dosya olarak eklenmez, sohbete yazılmaz.

## 3. Derleme ve TestFlight

1. GitHub → **Actions** → **Mobile** → **Run workflow** → *TestFlight'a yükle* işaretli → **Run workflow**
2. ~15 dk sonra derleme App Store Connect → uygulama → **TestFlight** sekmesinde görünür (Apple'ın işlemesi 5–30 dk)
3. **TestFlight** → **Internal Testing** → **+** → grup oluştur → kendi Apple hesabını tester olarak ekle
4. iPhone'da **TestFlight** uygulaması → davet → **Install**

Şifreleme sorusu çıkmaz: Info.plist'te `ITSAppUsesNonExemptEncryption = NO`.

## İkon ve açılış ekranı

`resources/icon.png` (1024×1024) ve `resources/splash.png` geçici tasarımdır. Değiştirmek için bu dosyaları güncelleyip `ios/App/App/Assets.xcassets` içindeki karşılıklarına kopyala.
