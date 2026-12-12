# Restaurant Translator · English · Español · 한국어

A simple web app for talking with coworkers at a restaurant in **English, Spanish and Korean**.
Every direction works (EN↔ES, EN↔KR, ES↔KR).

- **Mic buttons:** tap **Speak** (English), **Hablar** (Español) or **말하기** (한국어) and talk.
  It keeps listening, even through pauses, until you **tap the same button again**. Then what you said
  is translated into the other languages in use and read aloud.
- **Typing:** pick the language you're typing in (English / Español / 한국어), type, press Translate.
- **Settings** are tucked away behind the **⚙** button in the top bar (it shows the languages in use, e.g.
  `EN ⇄ ES`); tap it to open or close them.
- **Translate between** (settings): choose all three languages, or just one pair
  (English ⇄ Español, English ⇄ 한국어, Español ⇄ 한국어).
- Tap the speaker button next to any translation to hear it again. While it plays, the button turns into a
  stop (■) button — tap it again to stop.
- **Quick phrases:** choose the language to browse the phrases in (**Phrases in**) and the language to
  translate to and say out loud (**Translate & say in**). Tap a phrase to show and speak it. The phrases come
  pre-translated (in `PHRASES` in `app.js`), so they work instantly, even without internet.
- **Fix grammar before translating** (top bar, on by default): English and Spanish are cleaned up first with
  the free [LanguageTool](https://languagetool.org) checker. The card quietly shows the corrected sentence (no "you made a mistake" note). Korean isn't
  supported by LanguageTool, so it's translated as-is. If the checker is unreachable, the text is translated unchanged.
- Settings: auto read-aloud on/off, Spanish accent (México / EE. UU. / España), and speaking speed (a slider from 0.5× to 1.5×, default 0.85×).

## Use it

The app is published with GitHub Pages at:

**https://joonyoon-cyber.github.io/spanish-translator/**

On your phone, open that link and use "Add to Home Screen" so it opens like an app.
The first time you tap a microphone, the browser asks for microphone permission — allow it.

### Browser support

| Feature | Chrome (Android / desktop) | Safari (iPhone / Mac) | Firefox |
| --- | --- | --- | --- |
| Typing + translation | ✅ | ✅ | ✅ |
| Read aloud | ✅ | ✅ | ✅ |
| Voice input | ✅ | ✅ (iOS 14.5+) | ❌ |

Voice input uses the browser's built-in speech recognition, which needs an internet connection.
Translation also needs internet (Google Translate's free endpoint, with MyMemory as a backup).

## Run locally

Any static file server works, e.g.:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. (Microphones only work on `localhost` or `https://`.)

## Files

- `index.html` – page layout
- `style.css` – styling
- `app.js` – speech recognition, translation, read-aloud
- `sw.js`, `manifest.json`, `favicon.ico`, `icons/` – app icon, and lets it be installed on a phone home screen
- `.github/workflows/pages.yml` – deploys to GitHub Pages on every push to `main`
