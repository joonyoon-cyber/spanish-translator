(() => {
  "use strict";

  // ---------- Elements ----------
  const $ = (id) => document.getElementById(id);
  const conversation = $("conversation");
  const emptyState = $("emptyState");
  const statusEl = $("status");
  const autoSpeakEl = $("autoSpeak");
  const esLocaleEl = $("esLocale");
  const rateEl = $("rate");

  const SIDES = {
    en: { form: $("enForm"), text: $("enText"), mic: $("enMic"), from: "en", to: "es" },
    es: { form: $("esForm"), text: $("esText"), mic: $("esMic"), from: "es", to: "en" },
  };

  const SPEAKER_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3Zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4ZM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54Z"/></svg>';

  const PHRASES = [
    "Hello! How are you?",
    "Thank you very much.",
    "Please wait one moment.",
    "Can you help me, please?",
    "Can you repeat that more slowly?",
    "The order for table 5 is ready.",
    "Is this dish ready to go out?",
    "We need more clean plates.",
    "Please clean table 3.",
    "The customer has a nut allergy.",
    "The customer has a gluten allergy.",
    "No onions, please.",
    "Sauce on the side.",
    "This order needs to be remade.",
    "How long until the food is ready?",
    "We are out of this item.",
    "Please restock the napkins.",
    "Be careful, the floor is wet.",
    "Can you come in early tomorrow?",
    "What time is your break?",
    "Great job today!",
  ];

  // ---------- Settings (persisted) ----------
  const SETTINGS_KEY = "translator.settings.v1";
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    if (typeof saved.autoSpeak === "boolean") autoSpeakEl.checked = saved.autoSpeak;
    if (saved.esLocale) esLocaleEl.value = saved.esLocale;
    if (saved.rate) rateEl.value = saved.rate;
  } catch (_) { /* ignore */ }
  const saveSettings = () => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        autoSpeak: autoSpeakEl.checked,
        esLocale: esLocaleEl.value,
        rate: rateEl.value,
      }));
    } catch (_) { /* ignore */ }
  };
  [autoSpeakEl, esLocaleEl, rateEl].forEach((el) => el.addEventListener("change", saveSettings));

  const localeFor = (lang) => (lang === "es" ? esLocaleEl.value : "en-US");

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
      console.warn("Primary translator failed, trying backup:", err);
      return await translateMyMemory(text, from, to);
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
    // Prefer higher-quality voices when available.
    return pool.find((v) => /premium|enhanced|natural|google/i.test(v.name)) ||
      pool.find((v) => v.localService) || pool[0] || null;
  }

  let currentSpeakBtn = null;
  function speak(text, lang, btn) {
    if (!synth) { setStatus("Read-aloud is not supported in this browser."); return; }
    synth.cancel();
    if (currentSpeakBtn) currentSpeakBtn.classList.remove("speaking");
    const u = new SpeechSynthesisUtterance(text);
    const locale = localeFor(lang);
    u.lang = locale;
    const v = pickVoice(locale);
    if (v) u.voice = v;
    u.rate = parseFloat(rateEl.value) || 1;
    if (btn) {
      currentSpeakBtn = btn;
      btn.classList.add("speaking");
      const done = () => btn.classList.remove("speaking");
      u.onend = done;
      u.onerror = done;
    }
    synth.speak(u);
  }

  // iOS/Safari only allow speech after a user gesture: "unlock" on first tap.
  let speechUnlocked = false;
  function unlockSpeech() {
    if (speechUnlocked || !synth) return;
    speechUnlocked = true;
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    synth.speak(u);
  }
  document.addEventListener("pointerdown", unlockSpeech, { once: false, capture: true });

  // ---------- Conversation UI ----------
  function addMessage(original, from, to) {
    emptyState.hidden = true;
    const el = document.createElement("article");
    el.className = "msg pending from-" + from;
    el.innerHTML =
      '<div class="label"></div><div class="original"></div>' +
      '<div class="row"><div class="translated"></div>' +
      '<button type="button" class="speak" hidden>' + SPEAKER_ICON + "</button></div>";
    el.querySelector(".label").textContent = from === "en" ? "English → Español" : "Español → English";
    const origEl = el.querySelector(".original");
    origEl.textContent = original;
    origEl.lang = from;
    const trEl = el.querySelector(".translated");
    trEl.textContent = from === "en" ? "Traduciendo…" : "Translating…";
    trEl.lang = to;
    conversation.appendChild(el);
    el.scrollIntoView({ behavior: "smooth", block: "end" });
    return el;
  }

  async function handleInput(text, side) {
    text = (text || "").trim();
    if (!text) return;
    const { from, to } = SIDES[side];
    const el = addMessage(text, from, to);
    const trEl = el.querySelector(".translated");
    const btn = el.querySelector(".speak");
    try {
      const out = await translate(text, from, to);
      el.classList.remove("pending");
      trEl.textContent = out;
      btn.hidden = false;
      btn.setAttribute("aria-label", to === "es" ? "Leer en voz alta" : "Read aloud");
      btn.addEventListener("click", () => speak(out, to, btn));
      if (autoSpeakEl.checked) speak(out, to, btn);
      setStatus("");
    } catch (err) {
      console.error(err);
      el.classList.remove("pending");
      el.classList.add("error");
      trEl.textContent = "Could not translate. Check your internet connection and try again. / No se pudo traducir.";
    }
    el.scrollIntoView({ behavior: "smooth", block: "end" });
  }

  // ---------- Typing ----------
  Object.entries(SIDES).forEach(([side, s]) => {
    s.form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = s.text.value;
      s.text.value = "";
      handleInput(text, side);
    });
    // Enter sends, Shift+Enter makes a new line.
    s.text.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        s.form.requestSubmit();
      }
    });
  });

  // ---------- Speech recognition ----------
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognizer = null;
  let activeSide = null;

  function stopListening() {
    if (recognizer) {
      try { recognizer.stop(); } catch (_) { /* ignore */ }
    }
  }

  function startListening(side) {
    const s = SIDES[side];
    if (synth) synth.cancel(); // don't let the app hear itself
    const rec = new Recognition();
    rec.lang = localeFor(s.from);
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalText = "";
    recognizer = rec;
    activeSide = side;
    s.mic.classList.add("listening");
    s.mic.querySelector("span").textContent = side === "en" ? "Listening… tap to stop" : "Escuchando… toque para parar";
    Object.values(SIDES).forEach((o) => { if (o !== s) o.mic.disabled = true; });
    setStatus(side === "en" ? "Listening in English…" : "Escuchando en español…");

    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      s.text.value = (finalText + interim).trim();
    };

    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setStatus("Microphone permission was blocked. Allow mic access in your browser settings.");
      } else if (e.error === "no-speech") {
        setStatus(side === "en" ? "Didn't hear anything. Try again." : "No se escuchó nada. Intente otra vez.");
      } else if (e.error !== "aborted") {
        setStatus("Speech error: " + e.error);
      }
    };

    rec.onend = () => {
      s.mic.classList.remove("listening");
      s.mic.querySelector("span").textContent = side === "en" ? "Speak" : "Hablar";
      Object.values(SIDES).forEach((o) => { o.mic.disabled = false; });
      recognizer = null;
      activeSide = null;
      const text = (finalText || s.text.value).trim();
      if (text) {
        s.text.value = "";
        setStatus("");
        handleInput(text, side);
      }
    };

    try {
      rec.start();
    } catch (err) {
      console.error(err);
      rec.onend();
    }
  }

  Object.entries(SIDES).forEach(([side, s]) => {
    if (!Recognition) {
      s.mic.disabled = true;
      s.mic.title = "Voice input isn't supported in this browser. Use Chrome or Safari.";
      return;
    }
    s.mic.addEventListener("click", () => {
      if (activeSide === side) stopListening();
      else if (!activeSide) startListening(side);
    });
  });
  if (!Recognition) {
    setStatus("Voice input isn't supported in this browser — try Chrome or Safari. Typing still works.");
  }

  // ---------- Quick phrases ----------
  const phraseList = $("phraseList");
  PHRASES.forEach((p) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = p;
    b.addEventListener("click", () => handleInput(p, "en"));
    phraseList.appendChild(b);
  });

  // ---------- Clear ----------
  $("clearBtn").addEventListener("click", () => {
    if (synth) synth.cancel();
    conversation.querySelectorAll(".msg").forEach((m) => m.remove());
    emptyState.hidden = false;
    setStatus("");
  });

  // ---------- Offline shell ----------
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
