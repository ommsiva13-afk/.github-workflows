# SM AUDIO — Android APK & Google Play AAB Build Guide

This source package is ready to build **both**:
- **`.apk`** (`app-debug.apk`) — for direct mobile installation & testing
- **`.aab`** (`app-release.aab`) — Android App Bundle required for **Google Play Console** uploads

> **Note:** Compiling genuine `.apk` / `.aab` binaries requires the **Java 17 JDK** and **Android SDK / Gradle**, which are not installed in the browser preview sandbox. Use **Option 1 (GitHub Actions — no local install)** or **Option 2 (Android Studio / CLI)**.

---

## Option 1: Automatic Cloud Build (No Android Studio Needed)

1. Download **`sm-audio-android-src.zip`** using the **SRC** button in the app.
2. Unzip it and push the files to a **GitHub repository**.
3. The included workflow **`.github/workflows/android-build.yml`** runs automatically and generates both artifacts under **Actions → latest run → Artifacts**:
   - **`sm-audio-debug-apk`** (`app-debug.apk` — install directly on Android)
   - **`sm-audio-release-aab`** (`app-release.aab` — upload to Google Play Console)
4. *(For Play Store signing)* Create an upload keystore once with `keytool` (see Option 2 step 4), base64-encode it, and add these repository secrets in GitHub → **Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`

---

## Option 2: Build Locally with Capacitor & Android Studio

1. **Install dependencies and build the web bundle**
   ```bash
   npm install
   npm run build
   ```
2. **Add the Android project**
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   npx cap sync android
   ```
3. **Lock to landscape (recommended for the Touch Deck)**
   In `android/app/src/main/AndroidManifest.xml`, add `android:screenOrientation="sensorLandscape"` on `<activity android:name=".MainActivity" ... />`.
4. **Build the `.apk` (Direct Mobile Testing)**
   - CLI:
     ```bash
     cd android
     ./gradlew assembleDebug
     ```
     Output: **`android/app/build/outputs/apk/debug/app-debug.apk`**
   - Or Android Studio: `npx cap open android` → **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. **Create an upload keystore & build the signed `.aab` (Google Play Console)**
   ```bash
   keytool -genkey -v -keystore android/app/upload-keystore.jks \
     -alias sm-audio -keyalg RSA -keysize 2048 -validity 10000
   ```
   - In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle**, choose `upload-keystore.jks`, select **release**, and click **Finish**.
   - Or CLI:
     ```bash
     cd android
     ./gradlew bundleRelease \
       -Pandroid.injected.signing.store.file="$(pwd)/app/upload-keystore.jks" \
       -Pandroid.injected.signing.store.password="YOUR_STORE_PASSWORD" \
       -Pandroid.injected.signing.key.alias="sm-audio" \
       -Pandroid.injected.signing.key.password="YOUR_KEY_PASSWORD"
     ```
     Output: **`android/app/build/outputs/bundle/release/app-release.aab`**

---

## Option 3: Instant PWA Install (No Build Required)

Open the live **SM AUDIO** URL in **Chrome on Android**, then tap **App** in the top header (or Chrome menu → **Install app / Add to Home screen**). It installs fullscreen with offline caching.

## Option 4: Package Live URL via PWABuilder (`.apk` + `.aab`)

1. Open `https://www.pwabuilder.com/` and paste your published HTTPS SM AUDIO URL.
2. Select **Package for Stores → Android** to generate a signed **`.apk`** and Google Play **`.aab`**.
