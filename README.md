# Bermuda Community Solar (demo app)

Installable React app (works on iPhone, Android and desktop). All data is simulated and kept in the phone's browser storage.

**Demo login:** `demo@bermudasolar.bm` / `solar123`. "Create account" makes a new test resident.

## Run it on your computer
```
npm install
npm run dev      # open the address it prints; on your phone use the Network address
```

## Put it on GitHub with a free live link
1. Create an empty repository on github.com (e.g. `bermuda-community-solar`).
2. Upload all files from this folder (or `git init`, `git add .`, `git commit`, `git push`) to the `main` branch.
3. Repo **Settings → Pages → Source: GitHub Actions**. After the first push finishes (Actions tab), your link is `https://YOUR-NAME.github.io/REPO-NAME/`.
4. Every time you edit a file on GitHub and commit, the live app updates in about a minute.

## Install on a phone
- **iPhone:** open the link in Safari → Share → Add to Home Screen.
- **Android:** open in Chrome → menu → Install app.

## Where to change things
| I want to change | File |
|---|---|
| Token price, facility name/size, credit rate, dividend, seasonal history | `src/solar.js` |
| Sunrise/sunset or the shape of the day curve | `curve` in `src/solar.js` |
| Colors, light/dark theme | top lines of `src/styles.css` |
| Screens and text | `src/App.jsx` |
| Demo user, accounts, purchases | `src/api.js` |
| App name / icon | `index.html`, `public/manifest.webmanifest`, `public/*.png` |

## Adding a real backend later
Everything the screens need goes through `src/api.js` (login, signup, buyTokens, getTransactions…). Replace each function body with a `fetch()` to your server (or Supabase/Firebase) and keep the same return values. Before real use: hash passwords server-side, use real sessions/tokens, and move the simulated production feed to real meter data.

## Going native later (Option B)
- **Easiest: Capacitor.** Wraps this same code into real iOS/Android apps with almost no changes (`npm i @capacitor/core @capacitor/cli`, `npx cap add ios android`). Needs Xcode (Mac) for iPhone, plus Apple/Google developer accounts to publish.
- **React Native / Expo:** keep `src/api.js` and `src/solar.js` as they are; rewrite only the screens in `src/App.jsx` using `View`/`Text` instead of `div`/`span` and `StyleSheet` instead of CSS.
