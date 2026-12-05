# Google Play Publishing Preparation Checklist

## App Identity & Build
- [x] Unique Application ID configured (`com.arrowescape.ultimate` in `capacitor.config.ts`)
- [x] Portrait orientation & mobile-first responsive viewport configured
- [x] Offline-ready local assets & IndexedDB persistence
- [ ] Update `versionCode` and `versionName` in `android/app/build.gradle` before each release
- [ ] Build signed `app-release.aab` using release keystore (keep keystore backed up securely)

## Store Listing Assets
- [ ] **App Icon:** 512 × 512 px PNG (32-bit, no alpha transparency for Play Store)
- [ ] **Feature Graphic:** 1024 × 500 px PNG/JPG
- [ ] **Phone Screenshots:** At least 2–8 portrait screenshots (1080 × 1920 px or 9:16) showing Main Menu, Gameplay, Theme Shop, and Victory Screen
- [ ] **Short Description** (max 80 chars) & **Full Description** (max 4,000 chars)

## Policy & Compliance
- [ ] Host `docs/PRIVACY_POLICY.md` at a public HTTPS URL and link it in Google Play Console
- [ ] Complete **Data Safety** form in Play Console (indicate: No data collected, No data shared)
- [ ] Complete **Content Rating (IARC)** questionnaire
- [ ] Select **Target Audience** and confirm **Ads** declaration ("No, my app does not contain ads")

## Pre-Launch Testing
- [ ] Run `npm test` (verify all engine, storage, and 500-level solver tests pass)
- [ ] Test `app-release.aab` via **Internal Testing** track on physical Android devices (mid-range & flagship)
- [ ] Verify hardware back button, app background/foreground resume, audio/haptics toggles, and offline launch
