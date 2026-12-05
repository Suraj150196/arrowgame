# Android APK Build & Installation Guide — Arrow Escape Ultimate

## Prerequisites
- **Node.js** v20+ and **npm** v10+
- **Java JDK** 17 or 21+ (`JAVA_HOME` configured)
- **Android Studio / Android SDK** (Platform SDK 34/35 + Build-Tools + `platform-tools` / `adb` on `PATH`, with `ANDROID_HOME` configured)

---

## 1. Build Web Assets & Sync Capacitor
From the project root:
```bash
npm install
npm run generate:levels   # Optional: regenerates & verifies all 500 levels
npm run build
npx cap sync android
```

---

## 2. Build a Debug APK
From the `android/` directory:

**Windows (PowerShell / CMD):**
```powershell
cd android
.\gradlew.bat assembleDebug
```

**macOS / Linux:**
```bash
cd android
./gradlew assembleDebug
```

Output path:
`android/app/build/outputs/apk/debug/app-debug.apk`

---

## 3. Install Debug APK on an Android Device or Emulator
1. Enable **Developer Options** and **USB Debugging** on your Android phone (or boot an Android Emulator).
2. Connect via USB and verify device detection:
   ```bash
   adb devices
   ```
3. Install the APK:
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```
   Or copy `app-debug.apk` directly to your device and open it from the Files app (allow "Install unknown apps" when prompted).

---

## 4. Build a Signed Release APK / AAB (for Google Play)
1. **Generate a release keystore** (keep this file and passwords safe and out of git):
   ```bash
   keytool -genkey -v -keystore arrow-escape-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias arrowescape
   ```
2. **Configure signing** in `android/app/build.gradle` (or via `android/keystore.properties`):
   ```gradle
   signingConfigs {
       release {
           storeFile file("arrow-escape-release.jks")
           storePassword System.getenv("KEYSTORE_PASS")
           keyAlias "arrowescape"
           keyPassword System.getenv("KEY_PASS")
       }
   }
   ```
3. **Build the Release AAB (recommended for Play Store) or Release APK**:
   ```bash
   cd android
   ./gradlew bundleRelease      # -> android/app/build/outputs/bundle/release/app-release.aab
   ./gradlew assembleRelease    # -> android/app/build/outputs/apk/release/app-release.apk
   ```
