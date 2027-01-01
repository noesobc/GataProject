# Gata

Gata is a mobile workspace for group projects: accounts, projects with an invite code, tasks, team chat, activity history and an AI summary. The interface is in Romanian and in dark mode. Version 1.0 targets Android.

University project, delivered on 11 January 2027.

## Stack

- React Native with Expo SDK 58 and strict TypeScript
- Expo Router, with routes in `src/app`
- TanStack Query for server data
- Supabase: Postgres, Auth, Realtime and one Edge Function
- Gemini Flash-Lite, called only from the Edge Function
- Jest for business rules and permissions

## Getting started

Requirements: a current LTS release of Node.js and the Expo Go app on an Android phone.

```sh
npm install
cp .env.example .env   # then fill in the Supabase values
npm start
```

Scan the QR code shown in the terminal with Expo Go. The phone and the computer must be on the same Wi-Fi network. If they cannot see each other, run `npx expo start --tunnel` instead.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Starts the Expo development server |
| `npm run android` | Starts the server and opens the app on a connected Android device or emulator |
| `npm run typecheck` | Checks types with the TypeScript compiler |
| `npm run lint` | Runs ESLint with the Expo configuration |
| `npm test` | Runs the Jest tests |

## Environment variables

Listed in `.env.example`. Only public values belong in `.env`, because every `EXPO_PUBLIC_` variable ends up in the app bundle. The Gemini key and the Supabase secret key live in Supabase secrets. Never commit `.env`.

## Building a test APK

The `preview` profile in `eas.json` builds an APK for internal distribution on EAS Build. It needs a free Expo account. `eas-cli` is run with `npx`, so it is not a project dependency.

EAS does not upload `.env`, because it is in `.gitignore`. The build reads its variables from the `preview` environment on EAS instead, so the two `EXPO_PUBLIC_` variables must be set there. The `PERMISSIONS_TEST_*` variables are only for local tests and are never uploaded.

First time only:

```sh
npx eas-cli@latest login
npx eas-cli@latest init   # links the project and writes its ID to app.json
npx eas-cli@latest env:set preview --name EXPO_PUBLIC_SUPABASE_URL --visibility plaintext
npx eas-cli@latest env:set preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --visibility plaintext
npx eas-cli@latest env:list preview   # should list only those two
```

`env:set` asks for the value, so it does not stay in the shell history. Both values are public: they end up inside the APK. `EXPO_PUBLIC_SUPABASE_URL` must be the full Project URL, starting with `https://` (`https://<project-ref>.supabase.co`), not only the project ref. Otherwise the APK builds but the app closes as soon as it opens.

Each build:

```sh
npx eas-cli@latest build -p android -e preview
```

`react-native-reanimated` and `react-native-worklets` are listed in `package.json` although the code does not import them: `expo-router` and `expo-modules-core` need them, and listing them lets `npx expo install` pin the versions that SDK 58 supports. Without that, npm picks the newest ones, which break the native build. `react-native-gesture-handler` is listed for the same reason: `expo-router` accepts any version of it.

On the first build, let EAS generate the Android keystore. When the build finishes, the terminal shows a link and a QR code. Open it on the phone, download the APK and allow installing apps from that source.

## Structure

```
src/app/          routes, one file per screen
src/components/   shared components from DESIGN.md
src/features/     data hooks and rules, one folder per area
src/lib/          Supabase client and helpers
src/theme.ts      design tokens
src/strings.ts    Romanian interface text
supabase/         migrations and Edge Functions
docs/             plan, design screenshots and evidence
```

## Documentation

- `CLAUDE.md`: working rules for the repository
- `DESIGN.md`: design reference for every screen
- `docs/plan.md`: requirements, tasks and definition of done
