# Vault

Vault is a mobile app built with Expo / React Native for securely storing and managing your entries.

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS) and npm
- The [Expo Go](https://expo.dev/go) app on your phone (for quick testing), or Android Studio / Xcode if you want to run on an emulator/simulator

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root with the following variables:

   ```bash
   EXPO_PUBLIC_API_URL=<backend API base URL>
   EXPO_PUBLIC_LOGO_DEV_KEY=<logo.dev API key>
   ```

## Running the app

Start the Expo dev server:

```bash
npm start
```

Then scan the QR code with the Expo Go app (Android) or the Camera app (iOS).

You can also target a platform directly:

```bash
npm run android   # run on Android emulator/device
npm run ios       # run on iOS simulator/device
npm run web       # run in a browser
```

## Building

Production and preview builds are produced via [EAS Build](https://docs.expo.dev/build/introduction/), configured in `eas.json` (`development`, `preview`, `production`, and `apk` profiles).

## Get the APK

Don't want to build it yourself? Email **jshmslf@gmail.com** to request a ready-to-install APK.
