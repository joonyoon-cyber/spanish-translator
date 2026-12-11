# Restaurant Translator · English ⇄ Español

A simple web app for talking with Spanish-speaking coworkers at a restaurant.

- **English side:** speak or type in English → see it in Spanish, optionally read aloud.
- **Spanish side:** staff speak or type in Spanish → see it in English, optionally read aloud.
- Tap the speaker button on any message to hear it again.
- **Quick phrases** for common restaurant situations (allergies, orders, cleaning, schedules).
- Settings: auto read-aloud on/off, Spanish accent (México / EE. UU. / España), and speaking speed.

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
- `sw.js`, `manifest.json`, `icons/` – lets it be installed on a phone home screen
- `.github/workflows/pages.yml` – deploys to GitHub Pages on every push to `main`
