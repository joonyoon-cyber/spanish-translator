(() => {
  "use strict";

  // ---------- Languages ----------
  const LANGS = {
    en: {
      name: "English", tag: "EN", locale: () => "en-US",
      speak: "Speak", listening: "Listening… tap to stop", translate: "Translate",
      placeholder: "Type in English…", translating: "Translating…",
      heardNothing: "Didn't hear anything. Try again.", listeningStatus: "Listening in English…",
      readAloud: "Read aloud",
    },
    es: {
      name: "Español", tag: "ES", locale: () => esLocaleEl.value,
      speak: "Hablar", listening: "Escuchando… toque para parar", translate: "Traducir",
      placeholder: "Escriba en español…", translating: "Traduciendo…",
      heardNothing: "No se escuchó nada. Intente otra vez.", listeningStatus: "Escuchando en español…",
      readAloud: "Leer en voz alta",
    },
    ko: {
      name: "한국어", tag: "KR", locale: () => "ko-KR",
      speak: "말하기", listening: "듣는 중… 눌러서 중지", translate: "번역",
      placeholder: "한국어로 입력하세요…", translating: "번역 중…",
      heardNothing: "아무 소리도 들리지 않았어요. 다시 시도하세요.", listeningStatus: "한국어로 듣는 중…",
      readAloud: "소리 내어 읽기",
    },
  };
  const ORDER = ["en", "es", "ko"];

  // ---------- Elements ----------
  const $ = (id) => document.getElementById(id);
  const conversation = $("conversation");
  const emptyState = $("emptyState");
  const statusEl = $("status");
  const autoSpeakEl = $("autoSpeak");
  const grammarEl = $("grammarCheck");
  const esLocaleEl = $("esLocale");
  const rateEl = $("rate");
  const langModeEl = $("langMode");
  const micsEl = $("mics");
  const composer = $("composer");
  const textEl = $("text");
  const sendBtn = $("sendBtn");
  const typeLangsEl = $("typeLangs");

  const MIC_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"/></svg>';
  const SPEAKER_ICON =
    '<svg class="ic-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3Zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4ZM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54Z"/></svg>' +
    '<svg class="ic-stop" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';

  // Quick phrases, pre-translated so they work instantly (and without internet).
  const PHRASES = [
    { en: "Can you help me?", es: "¿Me puedes ayudar?", ko: "저 좀 도와줄 수 있어요?" },
    { en: "Come here, please.", es: "Ven aquí, por favor.", ko: "이리 와 주세요." },
    { en: "Let me show you.", es: "Déjame enseñarte.", ko: "제가 보여 줄게요." },
    { en: "Do it like this.", es: "Hazlo así.", ko: "이렇게 하세요." },
    { en: "Do it right now, please.", es: "Hazlo ahora mismo, por favor.", ko: "지금 바로 해 주세요." },
    { en: "Do this first.", es: "Haz esto primero.", ko: "이것 먼저 하세요." },
    { en: "Who did this?", es: "¿Quién hizo esto?", ko: "이거 누가 했어요?" },
    { en: "Clean the men's restroom.", es: "Limpia el baño de hombres.", ko: "남자 화장실 청소해 주세요." },
    { en: "Clean the women's restroom.", es: "Limpia el baño de mujeres.", ko: "여자 화장실 청소해 주세요." },
    { en: "Refill the paper towels.", es: "Rellena las toallas de papel.", ko: "종이 타월 채워 주세요." },
    { en: "Refill the soap dispenser.", es: "Rellena el dispensador de jabón.", ko: "비누 디스펜서 채워 주세요." },
    { en: "We need more clean grills.", es: "Necesitamos más parrillas limpias.", ko: "깨끗한 그릴이 더 필요해요." },
    { en: "We need more clean forks.", es: "Necesitamos más tenedores limpios.", ko: "깨끗한 포크가 더 필요해요." },
    { en: "We need more clean spoons.", es: "Necesitamos más cucharas limpias.", ko: "깨끗한 숟가락이 더 필요해요." },
    { en: "We need more clean tongs.", es: "Necesitamos más pinzas limpias.", ko: "깨끗한 집게가 더 필요해요." },
    { en: "We need more clean scissors.", es: "Necesitamos más tijeras limpias.", ko: "깨끗한 가위가 더 필요해요." },
  ];

  // ---------- State & settings ----------
  const SETTINGS_KEY = "translator.settings.v2";
  let active = new Set(ORDER);
  let typingLang = "en";
  let phraseFrom = "en";
  let phraseTo = "es";

  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    if (typeof saved.autoSpeak === "boolean") autoSpeakEl.checked = saved.autoSpeak;
    if (typeof saved.grammar === "boolean") grammarEl.checked = saved.grammar;
    if (saved.esLocale) esLocaleEl.value = saved.esLocale;
    // "0.95" was the old "Normal" default; move it to the new, slower default.
    if (saved.rate && saved.rate !== "0.95") rateEl.value = saved.rate;
    if (Array.isArray(saved.active)) {
      const a = saved.active.filter((l) => LANGS[l]);
      if (a.length >= 2) active = new Set(a);
    }
    if (LANGS[saved.typingLang]) typingLang = saved.typingLang;
    if (LANGS[saved.phraseFrom]) phraseFrom = saved.phraseFrom;
    if (LANGS[saved.phraseTo] && saved.phraseTo !== phraseFrom) phraseTo = saved.phraseTo;
  } catch (_) { /* ignore */ }

  const saveSettings = () => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        autoSpeak: autoSpeakEl.checked,
        grammar: grammarEl.checked,
        esLocale: esLocaleEl.value,
        rate: rateEl.value,
        active: Array.from(active),
        typingLang,
        phraseFrom,
        phraseTo,
      }));
    } catch (_) { /* ignore */ }
  };
  [autoSpeakEl, grammarEl, esLocaleEl, rateEl].forEach((el) => el.addEventListener("change", saveSettings));

  // Speed slider: show the value next to it.
  const rateValueEl = $("rateValue");
  const showRate = () => { rateValueEl.textContent = parseFloat(rateEl.value).toFixed(2).replace(/0$/, "") + "×"; };
  rateEl.addEventListener("input", showRate);
  showRate();

  const activeList = () => ORDER.filter((l) => active.has(l));
  const targetsFor = (from) => activeList().filter((l) => l !== from);
  const setStatus = (msg) => { statusEl.textContent = msg || ""; };

  // ---------- Translation ----------
  async function fetchJson(url, ms = 8000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function translateGoogle(text, from, to) {
    const url = "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t" +
      "&sl=" + from + "&tl=" + to + "&q=" + encodeURIComponent(text);
    const data = await fetchJson(url);
    const out = (data && data[0] || []).map((seg) => seg && seg[0]).filter(Boolean).join("");
    if (!out) throw new Error("Empty translation");
    return out;
  }

  async function translateMyMemory(text, from, to) {
    const url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) +
      "&langpair=" + from + "|" + to;
    const data = await fetchJson(url);
    const out = data && data.responseData && data.responseData.translatedText;
    if (!out || data.responseStatus >= 400) throw new Error("MyMemory failed");
    return out;
  }

  async function translate(text, from, to) {
    try {
      return await translateGoogle(text, from, to);
    } catch (err) {
      console.warn("Primary translator failed, retrying:", err);
    }
    await new Promise((r) => setTimeout(r, 500));
    try {
      return await translateGoogle(text, from, to);
    } catch (err) {
      console.warn("Primary translator failed again, trying backup:", err);
      return await translateMyMemory(text, from, to);
    }
  }

  // ---------- Grammar check (LanguageTool) ----------
  // LanguageTool supports English and Spanish. It has no Korean, so Korean is sent as-is.
  const GRAMMAR_LANG = { en: "en-US", es: "es" };

  // Resolves to { text, failed }.
  async function fixGrammar(text, lang) {
    const ltLang = GRAMMAR_LANG[lang];
    if (!ltLang) return { text, failed: false };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await fetch("https://api.languagetool.org/v2/check", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ text, language: ltLang }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      // Apply the top suggestion of each issue, from the end so offsets stay valid.
      const matches = (data.matches || [])
        .filter((m) => m.replacements && m.replacements.length)
        .filter((m) => {
          // Don't "correct" codes or names like A3, B12, or mid-sentence capitalised words.
          if (m.rule && m.rule.issueType === "misspelling") {
            const word = text.substr(m.offset, m.length);
            if (/\d/.test(word) || (m.offset > 0 && /^[A-ZÁÉÍÓÚÑ]/.test(word))) return false;
          }
          return true;
        })
        .sort((a, b) => b.offset - a.offset);
      let out = text;
      let lastStart = Infinity;
      for (const m of matches) {
        if (m.offset + m.length > lastStart) continue; // skip overlapping fixes
        out = out.slice(0, m.offset) + m.replacements[0].value + out.slice(m.offset + m.length);
        lastStart = m.offset;
      }
      return { text: out.trim() || text, failed: false };
    } catch (err) {
      console.warn("Grammar check skipped:", err);
      return { text, failed: true }; // never block translation because of the grammar check
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- Text-to-speech ----------
  const synth = window.speechSynthesis;
  let voices = [];
  const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
  if (synth) {
    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
  }

  function pickVoice(locale) {
    if (!voices.length) loadVoices();
    const norm = (s) => (s || "").toLowerCase().replace("_", "-");
    const want = norm(locale);
    const base = want.split("-")[0];
    const exact = voices.filter((v) => norm(v.lang) === want);
    const sameLang = voices.filter((v) => norm(v.lang).startsWith(base));
    const pool = exact.length ? exact : sameLang;
    return pool.find((v) => /premium|enhanced|natural|google/i.test(v.name)) ||
      pool.find((v) => v.localService) || pool[0] || null;
  }

  function stopSpeaking() {
    if (synth) synth.cancel();
    document.querySelectorAll(".speak.speaking").forEach((b) => b.classList.remove("speaking"));
  }

  // Queue an utterance. Pass interrupt=true to stop whatever is playing first.
  function speak(text, lang, btn, interrupt) {
    if (!synth) { setStatus("Read-aloud is not supported in this browser."); return; }
    if (interrupt) stopSpeaking();
    const u = new SpeechSynthesisUtterance(text);
    const locale = LANGS[lang].locale();
    u.lang = locale;
    const v = pickVoice(locale);
    if (v) u.voice = v;
    u.rate = parseFloat(rateEl.value) || 0.85;
    if (btn) {
      u.onstart = () => btn.classList.add("speaking");
      const done = () => btn.classList.remove("speaking");
      u.onend = done;
      u.onerror = done;
    }
    synth.speak(u);
  }

  // iOS/Safari only allow speech after a user gesture: "unlock" on first tap.
  let speechUnlocked = false;
  document.addEventListener("pointerdown", () => {
    if (speechUnlocked || !synth) return;
    speechUnlocked = true;
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    synth.speak(u);
  }, { capture: true });

  // ---------- Conversation ----------
  // opts.targets: languages to translate into (default: other active languages)
  // opts.known: ready-made translations { lang: text }; opts.speak: force read-aloud
  async function handleInput(text, from, opts = {}) {
    text = (text || "").trim();
    if (!text) return;
    const known = opts.known || {};
    const targets = opts.targets || targetsFor(from);
    if (!targets.length) return;

    emptyState.hidden = true;
    const card = document.createElement("article");
    card.className = "msg l-" + from;
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = LANGS[from].name;
    const orig = document.createElement("div");
    orig.className = "original";
    orig.lang = from;
    orig.textContent = text;
    card.append(label, orig);

    // Quick phrases are already correct; everything else can be cleaned up first.
    const checkGrammar = grammarEl.checked && !opts.known && GRAMMAR_LANG[from];
    const source = checkGrammar
      ? fixGrammar(text, from).then(({ text: fixed, failed }) => {
          if (failed) {
            const note = document.createElement("div");
            note.className = "fixed";
            note.textContent = "⚠ Grammar check couldn't be reached — translated as spoken.";
            orig.after(note);
          } else if (fixed !== text) {
            // Quietly show the corrected sentence; never point out the mistake.
            orig.textContent = fixed;
          }
          return fixed;
        })
      : Promise.resolve(text);

    const jobs = targets.map((to) => {
      const row = document.createElement("div");
      row.className = "tr pending l-" + to;
      row.innerHTML = '<span class="tag"></span><div class="translated"></div>' +
        '<button type="button" class="speak" hidden>' + SPEAKER_ICON + "</button>";
      row.querySelector(".tag").textContent = LANGS[to].tag;
      const out = row.querySelector(".translated");
      out.lang = to;
      out.textContent = LANGS[to].translating;
      const btn = row.querySelector(".speak");
      btn.setAttribute("aria-label", LANGS[to].readAloud);
      card.appendChild(row);

      const job = known[to] ? Promise.resolve(known[to]) : source.then((t) => translate(t, from, to));
      return job.then((result) => {
        row.classList.remove("pending");
        out.textContent = result;
        btn.hidden = false;
        btn.addEventListener("click", () => {
          // Tap while it's reading this one = stop. Otherwise read it (from the start).
          if (btn.classList.contains("speaking")) stopSpeaking();
          else speak(result, to, btn, true);
        });
        return { result, to, btn };
      }).catch((err) => {
        console.error(err);
        row.classList.remove("pending");
        row.classList.add("error");
        out.textContent = "Could not translate — check internet. / No se pudo traducir. / 번역할 수 없습니다.";
        return null;
      });
    });

    conversation.appendChild(card);
    card.scrollIntoView({ behavior: "smooth", block: "end" });

    const results = await Promise.all(jobs);
    card.scrollIntoView({ behavior: "smooth", block: "end" });
    if (opts.speak || autoSpeakEl.checked) {
      let first = true;
      results.forEach((r) => {
        if (!r) return;
        speak(r.result, r.to, r.btn, first); // read each translation in turn
        first = false;
      });
    }
  }

  // ---------- Typing ----------
  const typeButtons = {};
  ORDER.forEach((lang) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.className = "l-" + lang;
    b.textContent = LANGS[lang].name;
    b.addEventListener("click", () => { setTypingLang(lang); textEl.focus(); });
    typeLangsEl.appendChild(b);
    typeButtons[lang] = b;
  });

  function setTypingLang(lang) {
    typingLang = lang;
    composer.className = "composer l-" + lang;
    textEl.lang = lang;
    textEl.placeholder = LANGS[lang].placeholder;
    sendBtn.textContent = LANGS[lang].translate;
    ORDER.forEach((l) => typeButtons[l].setAttribute("aria-checked", String(l === lang)));
    saveSettings();
  }

  composer.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = textEl.value;
    textEl.value = "";
    handleInput(text, typingLang);
  });
  textEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      composer.requestSubmit();
    }
  });

  // ---------- Speech recognition ----------
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micButtons = {};
  let recognizer = null;
  let activeMic = null;

  ORDER.forEach((lang) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mic l-" + lang;
    b.innerHTML = MIC_ICON + '<span class="mic-label"></span><small></small>';
    b.querySelector(".mic-label").textContent = LANGS[lang].speak;
    b.querySelector("small").textContent = LANGS[lang].name;
    b.setAttribute("aria-label", LANGS[lang].speak + " (" + LANGS[lang].name + ")");
    if (!Recognition) {
      b.disabled = true;
      b.title = "Voice input isn't supported in this browser. Use Chrome or Safari.";
    } else {
      b.addEventListener("click", () => {
        if (activeMic === lang) stopListening();
        else if (!activeMic) startListening(lang);
      });
    }
    micsEl.appendChild(b);
    micButtons[lang] = b;
  });

  let stopRequested = false;

  function stopListening() {
    stopRequested = true;
    if (recognizer) {
      try { recognizer.stop(); } catch (_) { /* ignore */ }
    }
  }

  // Keeps listening until the same mic button is tapped again. Browsers end a
  // recognition session on their own after pauses, so we quietly start a new
  // session each time that happens and keep the text heard so far.
  function startListening(lang) {
    const L = LANGS[lang];
    const mic = micButtons[lang];
    if (synth) synth.cancel(); // don't let the app hear itself

    let committed = "";   // text from earlier (auto-restarted) sessions
    let sessionText = ""; // text from the current session
    let shown = "";       // exactly what is on screen; this is what gets translated
    let quickEnds = 0;    // sessions that died immediately (to avoid a restart loop)
    let fatal = false;
    stopRequested = false;
    activeMic = lang;
    mic.classList.add("listening");
    mic.querySelector(".mic-label").textContent = L.listening;
    ORDER.forEach((l) => { if (l !== lang) micButtons[l].disabled = true; });
    setStatus(L.listeningStatus);

    const joined = () => (committed + " " + sessionText).replace(/\s+/g, " ").trim();

    function finish() {
      mic.classList.remove("listening");
      mic.querySelector(".mic-label").textContent = L.speak;
      ORDER.forEach((l) => { micButtons[l].disabled = false; });
      recognizer = null;
      activeMic = null;
      const text = shown;
      if (text) {
        setStatus("");
        handleInput(text, lang);
      } else if (!fatal) {
        setStatus(L.heardNothing);
      }
    }

    function session() {
      const rec = new Recognition();
      rec.lang = L.locale();
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 1;
      recognizer = rec;
      sessionText = "";
      const startedAt = Date.now();

      rec.onresult = (e) => {
        // Rebuild this session's text from all its results (avoids duplicates).
        let t = "";
        for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + " ";
        const before = sessionText;
        sessionText = t;
        const next = joined();
        // After "stop" is tapped, some browsers (iPhone Safari) send one more
        // result that can undo the corrections already shown. Only accept late
        // results that add words to what's on screen, never ones that replace it.
        if (stopRequested && shown && !next.startsWith(shown)) {
          sessionText = before;
          return;
        }
        shown = next;
        setStatus("“" + shown + "”");
      };

      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          fatal = true;
          setStatus("Microphone permission was blocked. Allow mic access in your browser settings.");
        } else if (e.error === "language-not-supported") {
          fatal = true;
          setStatus("Voice input for " + L.name + " isn't supported in this browser.");
        } else if (e.error === "audio-capture") {
          fatal = true;
          setStatus("No microphone found.");
        }
        // "no-speech", "network", "aborted": just keep listening (handled in onend).
      };

      rec.onend = () => {
        committed = shown;
        sessionText = "";
        quickEnds = Date.now() - startedAt < 1000 ? quickEnds + 1 : 0;
        if (stopRequested || fatal || quickEnds >= 5) {
          finish();
          return;
        }
        try {
          session();
        } catch (err) {
          console.error(err);
          finish();
        }
      };

      rec.start();
    }

    try {
      session();
    } catch (err) {
      console.error(err);
      finish();
    }
  }

  if (!Recognition) {
    setStatus("Voice input isn't supported in this browser — try Chrome or Safari. Typing still works.");
  }

  // ---------- Which languages are in use ----------
  function applyActive() {
    langModeEl.value = activeList().join(",");
    ORDER.forEach((l) => {
      micButtons[l].hidden = !active.has(l);
      typeButtons[l].hidden = !active.has(l);
    });
    if (!active.has(typingLang)) typingLang = activeList()[0];
    setTypingLang(typingLang);
  }

  langModeEl.addEventListener("change", () => {
    active = new Set(langModeEl.value.split(","));
    if (activeMic && !active.has(activeMic)) stopListening();
    setStatus("");
    applyActive();
  });

  applyActive();

  // ---------- Quick phrases ----------
  const phraseList = $("phraseList");
  const phraseFromEl = $("phraseFrom");
  const phraseToEl = $("phraseTo");
  ORDER.forEach((l) => {
    phraseFromEl.add(new Option(LANGS[l].name, l));
    phraseToEl.add(new Option(LANGS[l].name, l));
  });

  function renderPhrases() {
    // Target can't be the same as the browsing language.
    if (phraseTo === phraseFrom) phraseTo = ORDER.find((l) => l !== phraseFrom);
    phraseFromEl.value = phraseFrom;
    phraseToEl.value = phraseTo;
    Array.from(phraseToEl.options).forEach((o) => { o.disabled = o.value === phraseFrom; });
    phraseList.className = "phrase-list l-" + phraseFrom;
    phraseList.replaceChildren(...PHRASES.map((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.lang = phraseFrom;
      b.textContent = p[phraseFrom];
      b.addEventListener("click", () =>
        handleInput(p[phraseFrom], phraseFrom, {
          targets: [phraseTo],
          known: { [phraseTo]: p[phraseTo] },
          speak: true,
        }));
      return b;
    }));
    saveSettings();
  }

  phraseFromEl.addEventListener("change", () => { phraseFrom = phraseFromEl.value; renderPhrases(); });
  phraseToEl.addEventListener("change", () => { phraseTo = phraseToEl.value; renderPhrases(); });
  renderPhrases();

  // ---------- Clear ----------
  $("clearBtn").addEventListener("click", () => {
    if (synth) synth.cancel();
    conversation.querySelectorAll(".msg").forEach((m) => m.remove());
    emptyState.hidden = false;
    setStatus("");
  });

  // ---------- Collapsible settings ----------
  const settingsEl = $("settings");
  const settingsBtn = $("settingsBtn");
  const settingsSummary = $("settingsSummary");
  const OPEN_KEY = "translator.settingsOpen";

  function updateSummary() {
    const pair = activeList().map((l) => LANGS[l].tag).join(" ⇄ ");
    settingsSummary.textContent = settingsEl.hidden ? pair : "Close";
  }
  function setSettingsOpen(open) {
    settingsEl.hidden = !open;
    settingsBtn.setAttribute("aria-expanded", String(open));
    try { localStorage.setItem(OPEN_KEY, open ? "1" : "0"); } catch (_) { /* ignore */ }
    updateSummary();
  }
  settingsBtn.addEventListener("click", () => setSettingsOpen(settingsEl.hidden));
  langModeEl.addEventListener("change", updateSummary);
  let startOpen = false;
  try { startOpen = localStorage.getItem(OPEN_KEY) === "1"; } catch (_) { /* ignore */ }
  setSettingsOpen(startOpen);

  // ---------- Offline shell ----------
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
