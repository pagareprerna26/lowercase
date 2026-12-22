(() => {
  "use strict";

  const MAX_CHARS = 5000;
  const MYMEMORY_CHUNK_BYTES = 450;
  const HISTORY_KEY = "linguaflow_history_v1";
  const SETTINGS_KEY = "linguaflow_settings_v1";
  const THEME_KEY = "linguaflow_theme_v1";
  const MAX_HISTORY = 12;

  const LANGUAGES = [
    { code: "en", name: "English", speech: "en-US" },
    { code: "mr", name: "Marathi", speech: "mr-IN" },
    { code: "hi", name: "Hindi", speech: "hi-IN" },
    { code: "gu", name: "Gujarati", speech: "gu-IN" },
    { code: "ta", name: "Tamil", speech: "ta-IN" },
    { code: "te", name: "Telugu", speech: "te-IN" },
    { code: "bn", name: "Bengali", speech: "bn-IN" },
    { code: "kn", name: "Kannada", speech: "kn-IN" },
    { code: "ml", name: "Malayalam", speech: "ml-IN" },
    { code: "pa", name: "Punjabi", speech: "pa-IN" },
    { code: "ur", name: "Urdu", speech: "ur-PK" },
    { code: "es", name: "Spanish", speech: "es-ES" },
    { code: "fr", name: "French", speech: "fr-FR" },
    { code: "de", name: "German", speech: "de-DE" },
    { code: "it", name: "Italian", speech: "it-IT" },
    { code: "pt", name: "Portuguese", speech: "pt-BR" },
    { code: "ru", name: "Russian", speech: "ru-RU" },
    { code: "ar", name: "Arabic", speech: "ar-SA" },
    { code: "zh-CN", name: "Chinese (Simplified)", msCode: "zh-Hans", speech: "zh-CN" },
    { code: "ja", name: "Japanese", speech: "ja-JP" },
    { code: "ko", name: "Korean", speech: "ko-KR" },
    { code: "nl", name: "Dutch", speech: "nl-NL" },
    { code: "tr", name: "Turkish", speech: "tr-TR" },
    { code: "id", name: "Indonesian", speech: "id-ID" },
    { code: "vi", name: "Vietnamese", speech: "vi-VN" },
    { code: "th", name: "Thai", speech: "th-TH" },
  ];

  // DOM Elements
  const el = {
    sourceLang: document.getElementById("sourceLang"),
    targetLang: document.getElementById("targetLang"),
    swapBtn: document.getElementById("swapBtn"),
    sourceText: document.getElementById("sourceText"),
    targetText: document.getElementById("targetText"),
    charCount: document.getElementById("charCount"),
    clearBtn: document.getElementById("clearBtn"),
    pasteBtn: document.getElementById("pasteBtn"),
    translateBtn: document.getElementById("translateBtn"),
    loadingOverlay: document.getElementById("loadingOverlay"),
    errorBanner: document.getElementById("errorBanner"),
    errorText: document.getElementById("errorText"),
    dismissError: document.getElementById("dismissError"),
    detectedLangBadge: document.getElementById("detectedLangBadge"),
    statusHint: document.getElementById("statusHint"),
    copySourceBtn: document.getElementById("copySourceBtn"),
    copyTargetBtn: document.getElementById("copyTargetBtn"),
    speakSourceBtn: document.getElementById("speakSourceBtn"),
    speakTargetBtn: document.getElementById("speakTargetBtn"),
    historyList: document.getElementById("historyList"),
    clearHistoryBtn: document.getElementById("clearHistoryBtn"),
    themeToggle: document.getElementById("themeToggle"),
    themeIconSun: document.getElementById("themeIconSun"),
    themeIconMoon: document.getElementById("themeIconMoon"),
    providerBadge: document.getElementById("providerBadge"),
    settingsBtn: document.getElementById("settingsBtn"),
    settingsModal: document.getElementById("settingsModal"),
    closeSettingsBtn: document.getElementById("closeSettingsBtn"),
    cancelSettingsBtn: document.getElementById("cancelSettingsBtn"),
    saveSettingsBtn: document.getElementById("saveSettingsBtn"),
    apiProvider: document.getElementById("apiProvider"),
    mymemoryFields: document.getElementById("mymemoryFields"),
    googleFields: document.getElementById("googleFields"),
    microsoftFields: document.getElementById("microsoftFields"),
    mymemoryEmail: document.getElementById("mymemoryEmail"),
    googleApiKey: document.getElementById("googleApiKey"),
    microsoftApiKey: document.getElementById("microsoftApiKey"),
    microsoftRegion: document.getElementById("microsoftRegion"),
    toast: document.getElementById("toast"),
  };

  let lastDetectedCode = "";
  let toastTimer = null;
  let activeSpeakButton = null;
  let swapRotation = false;

  const defaultSettings = {
    provider: "mymemory",
    mymemoryEmail: "",
    googleApiKey: "",
    microsoftApiKey: "",
    microsoftRegion: "",
  };

  let settings = loadSettings();
  let history = loadHistory();

  // Helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function loadSettings() {
    return { ...defaultSettings, ...loadJSON(SETTINGS_KEY, {}) };
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadHistory() {
    const items = loadJSON(HISTORY_KEY, []);
    return Array.isArray(items) ? items : [];
  }

  function saveHistory() {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getLanguageByCode(code) {
    if (!code) return null;
    const normalized = code.toLowerCase();
    const base = normalized.split("-")[0];
    return (
      LANGUAGES.find((l) => l.code.toLowerCase() === normalized) ||
      LANGUAGES.find((l) => l.code.toLowerCase() === base) ||
      null
    );
  }

  function getLanguageName(code) {
    if (code === "auto") return "Auto-Detect";
    const match = getLanguageByCode(code);
    return match ? match.name : code.toUpperCase();
  }

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2400);
  }

  function showError(message) {
    el.errorText.textContent = message;
    el.errorBanner.classList.remove("hidden");
  }

  function hideError() {
    el.errorBanner.classList.add("hidden");
    el.errorText.textContent = "";
  }

  function setLoading(isLoading) {
    el.loadingOverlay.classList.toggle("hidden", !isLoading);
    el.translateBtn.disabled = isLoading;
  }

  function updateProviderBadge() {
    const labels = {
      mymemory: "MyMemory API",
      google: "Google Translate API",
      microsoft: "Microsoft Translator",
    };
    el.providerBadge.textContent = labels[settings.provider] || "MyMemory API";
  }

  // Initialization
  function populateLanguages() {
    const autoOpt = new Option("Auto-Detect", "auto");
    el.sourceLang.add(autoOpt);

    LANGUAGES.forEach((lang) => {
      el.sourceLang.add(new Option(lang.name, lang.code));
      el.targetLang.add(new Option(lang.name, lang.code));
    });

    el.sourceLang.value = "en";
    el.targetLang.value = "mr";
  }

  function applyTheme(theme) {
    const resolved = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);
    el.themeIconSun.classList.toggle("hidden", resolved === "dark");
    el.themeIconMoon.classList.toggle("hidden", resolved !== "dark");
    try {
      localStorage.setItem(THEME_KEY, resolved);
    } catch {
      // Ignore storage errors
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {
      saved = null;
    }
    if (saved) {
      applyTheme(saved);
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      applyTheme("dark");
    } else {
      applyTheme("light");
    }
  }

  function updateCharCount() {
    const len = el.sourceText.value.length;
    el.charCount.textContent = `${len} / ${MAX_CHARS}`;
    el.charCount.classList.toggle("near-limit", len >= MAX_CHARS - 200);
    el.clearBtn.classList.toggle("hidden", len === 0);
  }

  // Split long text into UTF-8 byte-safe chunks for MyMemory API
  function splitTextForMyMemory(text, maxBytes = MYMEMORY_CHUNK_BYTES) {
    const encoder = new TextEncoder();
    if (encoder.encode(text).length <= maxBytes) return [text];

    const segments = text.match(/[^.!?\n]+[.!?\n]*/g) || [text];
    const chunks = [];
    let current = "";

    const pushHardSplit = (str) => {
      const words = str.split(/(\s+)/);
      let buf = "";
      for (const word of words) {
        if (encoder.encode(buf + word).length > maxBytes) {
          if (buf.trim()) chunks.push(buf.trim());
          if (encoder.encode(word).length > maxBytes) {
            let slice = "";
            for (const ch of word) {
              if (encoder.encode(slice + ch).length > maxBytes) {
                chunks.push(slice);
                slice = ch;
              } else {
                slice += ch;
              }
            }
            buf = slice;
          } else {
            buf = word;
          }
        } else {
          buf += word;
        }
      }
      if (buf.trim()) chunks.push(buf.trim());
    };

    for (const seg of segments) {
      if (encoder.encode(current + seg).length <= maxBytes) {
        current += seg;
      } else {
        if (current.trim()) chunks.push(current.trim());
        if (encoder.encode(seg).length > maxBytes) {
          pushHardSplit(seg);
          current = "";
        } else {
          current = seg;
        }
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks.length ? chunks : [text];
  }

  // Translation Providers
  async function translateWithMyMemory(text, source, target) {
    const sl = source === "auto" ? "Autodetect" : source;
    const chunks = splitTextForMyMemory(text);
    const translatedParts = [];
    let detected = "";

    for (const chunk of chunks) {
      const params = new URLSearchParams({
        q: chunk,
        langpair: `${sl}|${target}`,
      });
      if (settings.mymemoryEmail.trim()) {
        params.set("de", settings.mymemoryEmail.trim());
      }

      const response = await fetch(`https://api.mymemory.translated.net/get?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`MyMemory API returned HTTP ${response.status}.`);
      }

      const data = await response.json();
      if (data.responseStatus && Number(data.responseStatus) !== 200) {
        const detail = data.responseDetails || data.responseData?.translatedText || "Translation failed.";
        throw new Error(detail);
      }

      const translated = data.responseData?.translatedText;
      if (typeof translated !== "string") {
        throw new Error("Unexpected response format from MyMemory API.");
      }

      if (!detected && data.responseData?.detectedLanguage) {
        detected = data.responseData.detectedLanguage;
      }
      translatedParts.push(decodeHtmlEntities(translated));
    }

    return {
      text: translatedParts.join(" ").replace(/\s+\n/g, "\n"),
      detectedLanguage: source === "auto" ? detected : "",
    };
  }

  async function translateWithGoogle(text, source, target) {
    const apiKey = settings.googleApiKey.trim();
    if (!apiKey) {
      throw new Error("Please enter your Google Cloud Translation API key in Settings.");
    }

    const body = { q: text, target, format: "text" };
    if (source !== "auto") body.source = source;

    const response = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || `Google Translate API returned HTTP ${response.status}.`);
    }

    const item = data.data?.translations?.[0];
    if (!item || typeof item.translatedText !== "string") {
      throw new Error("Unexpected response format from Google Translate API.");
    }

    return {
      text: decodeHtmlEntities(item.translatedText),
      detectedLanguage: source === "auto" ? item.detectedSourceLanguage || "" : "",
    };
  }

  async function translateWithMicrosoft(text, source, target) {
    const apiKey = settings.microsoftApiKey.trim();
    const region = settings.microsoftRegion.trim();
    if (!apiKey || !region) {
      throw new Error("Please enter your Microsoft Translator key and region in Settings.");
    }

    const toLang = getLanguageByCode(target)?.msCode || target;
    const params = new URLSearchParams({ "api-version": "3.0", to: toLang });
    if (source !== "auto") {
      params.set("from", getLanguageByCode(source)?.msCode || source);
    }

    const response = await fetch(
      `https://api.cognitive.microsofttranslator.com/translate?${params.toString()}`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": apiKey,
          "Ocp-Apim-Subscription-Region": region,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([{ Text: text }]),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || `Microsoft Translator returned HTTP ${response.status}.`);
    }

    const entry = data?.[0];
    const translated = entry?.translations?.[0]?.text;
    if (typeof translated !== "string") {
      throw new Error("Unexpected response format from Microsoft Translator.");
    }

    return {
      text: translated,
      detectedLanguage: source === "auto" ? entry?.detectedLanguage?.language || "" : "",
    };
  }

  function decodeHtmlEntities(text) {
    const txt = document.createElement("textarea");
    txt.innerHTML = text;
    return txt.value;
  }

  // Main Translate Action
  async function handleTranslate() {
    hideError();
    el.statusHint.textContent = "";
    const text = el.sourceText.value.trim();

    if (!text) {
      el.targetText.value = "";
      el.detectedLangBadge.classList.add("hidden");
      showError("Please enter some text to translate.");
      el.sourceText.focus();
      return;
    }

    const source = el.sourceLang.value;
    const target = el.targetLang.value;

    if (source !== "auto" && source === target) {
      el.targetText.value = text;
      el.detectedLangBadge.classList.add("hidden");
      el.statusHint.textContent = "Same language selected";
      return;
    }

    stopSpeech();
    setLoading(true);
    const startTime = performance.now();

    try {
      let result;
      if (settings.provider === "google") {
        result = await translateWithGoogle(text, source, target);
      } else if (settings.provider === "microsoft") {
        result = await translateWithMicrosoft(text, source, target);
      } else {
        result = await translateWithMyMemory(text, source, target);
      }

      el.targetText.value = result.text;

      if (result.detectedLanguage) {
        const matched = getLanguageByCode(result.detectedLanguage);
        lastDetectedCode = matched ? matched.code : "";
        el.detectedLangBadge.textContent = `Detected: ${getLanguageName(result.detectedLanguage)}`;
        el.detectedLangBadge.classList.remove("hidden");
      } else {
        lastDetectedCode = "";
        el.detectedLangBadge.classList.add("hidden");
      }

      const elapsed = ((performance.now() - startTime) / 1000).toFixed(2);
      el.statusHint.textContent = `Done in ${elapsed}s`;

      addHistoryItem({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        source: lastDetectedCode && source === "auto" ? lastDetectedCode : source,
        target,
        sourceText: text,
        targetText: result.text,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      showError(err.message || "Unable to translate right now. Please check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  // Swap Languages
  function handleSwap() {
    swapRotation = !swapRotation;
    el.swapBtn.classList.toggle("rotated", swapRotation);

    const oldSource = el.sourceLang.value;
    const oldTarget = el.targetLang.value;
    const nextSource = oldTarget;
    const nextTarget = oldSource === "auto" ? (lastDetectedCode || "en") : oldSource;

    if (nextSource === nextTarget) return;

    el.sourceLang.value = nextSource;
    el.targetLang.value = nextTarget;

    const oldSourceText = el.sourceText.value;
    const oldTargetText = el.targetText.value;
    if (oldTargetText.trim()) {
      el.sourceText.value = oldTargetText;
      el.targetText.value = oldSourceText;
      updateCharCount();
    }

    el.detectedLangBadge.classList.add("hidden");
    lastDetectedCode = "";
    stopSpeech();
  }

  // Copy to Clipboard
  async function copyText(text, label) {
    if (!text.trim()) {
      showToast("Nothing to copy yet");
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard`);
    } catch {
      // Fallback for older browsers or file:// restrictions
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand("copy");
        showToast(`${label} copied to clipboard`);
      } catch {
        showToast("Copy failed — please copy manually");
      }
      document.body.removeChild(temp);
    }
  }

  // Text-to-Speech (Web Speech API)
  function stopSpeech() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (activeSpeakButton) {
      activeSpeakButton.classList.remove("active");
      const label = activeSpeakButton.querySelector("span");
      if (label) label.textContent = "Listen";
      activeSpeakButton = null;
    }
  }

  function speakText(text, langCode, button) {
    if (!("speechSynthesis" in window)) {
      showToast("Text-to-speech is not supported in this browser");
      return;
    }
    if (!text.trim()) {
      showToast("No text to read aloud");
      return;
    }

    if (activeSpeakButton === button) {
      stopSpeech();
      return;
    }

    stopSpeech();

    const resolvedCode = langCode === "auto" ? (lastDetectedCode || "en") : langCode;
    const langInfo = getLanguageByCode(resolvedCode);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langInfo?.speech || resolvedCode;
    utterance.rate = 0.96;

    const voices = window.speechSynthesis.getVoices();
    const exactVoice = voices.find((v) => v.lang.toLowerCase() === utterance.lang.toLowerCase());
    const prefixVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(utterance.lang.split("-")[0].toLowerCase())
    );
    if (exactVoice || prefixVoice) {
      utterance.voice = exactVoice || prefixVoice;
    }

    button.classList.add("active");
    const label = button.querySelector("span");
    if (label) label.textContent = "Stop";
    activeSpeakButton = button;

    utterance.onend = stopSpeech;
    utterance.onerror = () => {
      stopSpeech();
      showToast("Could not play audio for this language");
    };

    window.speechSynthesis.speak(utterance);
  }

  // History
  function addHistoryItem(item) {
    history = history.filter(
      (h) => !(h.source === item.source && h.target === item.target && h.sourceText === item.sourceText)
    );
    history.unshift(item);
    if (history.length > MAX_HISTORY) {
      history = history.slice(0, MAX_HISTORY);
    }
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    el.historyList.innerHTML = "";
    el.clearHistoryBtn.classList.toggle("hidden", history.length === 0);

    if (history.length === 0) {
      const empty = document.createElement("p");
      empty.className = "history-empty";
      empty.textContent = "Your recent translations will appear here.";
      el.historyList.appendChild(empty);
      return;
    }

    history.forEach((item) => {
      const card = document.createElement("article");
      card.className = "history-item";
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");

      const meta = document.createElement("div");
      meta.className = "history-meta";

      const langLabel = document.createElement("span");
      langLabel.textContent = `${getLanguageName(item.source)} → ${getLanguageName(item.target)}`;

      const delBtn = document.createElement("button");
      delBtn.className = "history-delete";
      delBtn.type = "button";
      delBtn.title = "Remove from history";
      delBtn.setAttribute("aria-label", "Remove from history");
      delBtn.textContent = "×";
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        history = history.filter((h) => h.id !== item.id);
        saveHistory();
        renderHistory();
      });

      meta.append(langLabel, delBtn);

      const src = document.createElement("div");
      src.className = "history-source";
      src.textContent = item.sourceText;

      const tgt = document.createElement("div");
      tgt.className = "history-target";
      tgt.textContent = item.targetText;

      card.append(meta, src, tgt);

      const restore = () => {
        el.sourceLang.value = item.source === "auto" ? "auto" : item.source;
        el.targetLang.value = item.target;
        el.sourceText.value = item.sourceText;
        el.targetText.value = item.targetText;
        el.detectedLangBadge.classList.add("hidden");
        updateCharCount();
        hideError();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };

      card.addEventListener("click", restore);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          restore();
        }
      });

      el.historyList.appendChild(card);
    });
  }

  // Settings Modal
  function toggleProviderFields(provider) {
    el.mymemoryFields.classList.toggle("hidden", provider !== "mymemory");
    el.googleFields.classList.toggle("hidden", provider !== "google");
    el.microsoftFields.classList.toggle("hidden", provider !== "microsoft");
  }

  function openSettings() {
    el.apiProvider.value = settings.provider;
    el.mymemoryEmail.value = settings.mymemoryEmail;
    el.googleApiKey.value = settings.googleApiKey;
    el.microsoftApiKey.value = settings.microsoftApiKey;
    el.microsoftRegion.value = settings.microsoftRegion;
    toggleProviderFields(settings.provider);
    el.settingsModal.classList.remove("hidden");
  }

  function closeSettings() {
    el.settingsModal.classList.add("hidden");
  }

  function bindEvents() {
    el.translateBtn.addEventListener("click", handleTranslate);
    el.swapBtn.addEventListener("click", handleSwap);
    el.dismissError.addEventListener("click", hideError);

    el.sourceText.addEventListener("input", () => {
      updateCharCount();
      if (!el.sourceText.value.trim()) {
        el.targetText.value = "";
        el.detectedLangBadge.classList.add("hidden");
        el.statusHint.textContent = "";
      }
    });

    el.sourceText.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleTranslate();
      }
    });

    el.clearBtn.addEventListener("click", () => {
      el.sourceText.value = "";
      el.targetText.value = "";
      el.detectedLangBadge.classList.add("hidden");
      el.statusHint.textContent = "";
      lastDetectedCode = "";
      hideError();
      stopSpeech();
      updateCharCount();
      el.sourceText.focus();
    });

    el.pasteBtn.addEventListener("click", async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          el.sourceText.value = text.slice(0, MAX_CHARS);
          updateCharCount();
          hideError();
          showToast("Text pasted");
        } else {
          showToast("Clipboard is empty");
        }
      } catch {
        showToast("Clipboard permission denied — press Ctrl+V");
      }
    });

    el.copySourceBtn.addEventListener("click", () => copyText(el.sourceText.value, "Source text"));
    el.copyTargetBtn.addEventListener("click", () => copyText(el.targetText.value, "Translation"));

    el.speakSourceBtn.addEventListener("click", () =>
      speakText(el.sourceText.value, el.sourceLang.value, el.speakSourceBtn)
    );
    el.speakTargetBtn.addEventListener("click", () =>
      speakText(el.targetText.value, el.targetLang.value, el.speakTargetBtn)
    );

    document.querySelectorAll(".sample-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        el.sourceText.value = chip.dataset.sample || "";
        updateCharCount();
        hideError();
        handleTranslate();
      });
    });

    el.clearHistoryBtn.addEventListener("click", () => {
      history = [];
      saveHistory();
      renderHistory();
      showToast("History cleared");
    });

    el.themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // Settings
    el.settingsBtn.addEventListener("click", openSettings);
    el.closeSettingsBtn.addEventListener("click", closeSettings);
    el.cancelSettingsBtn.addEventListener("click", closeSettings);
    el.settingsModal.addEventListener("click", (e) => {
      if (e.target === el.settingsModal) closeSettings();
    });
    el.apiProvider.addEventListener("change", () => toggleProviderFields(el.apiProvider.value));

    el.saveSettingsBtn.addEventListener("click", () => {
      settings = {
        provider: el.apiProvider.value,
        mymemoryEmail: el.mymemoryEmail.value.trim(),
        googleApiKey: el.googleApiKey.value.trim(),
        microsoftApiKey: el.microsoftApiKey.value.trim(),
        microsoftRegion: el.microsoftRegion.value.trim(),
      };
      saveSettings();
      updateProviderBadge();
      closeSettings();
      hideError();
      showToast("API settings saved");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.settingsModal.classList.contains("hidden")) {
        closeSettings();
      }
    });
  }

  // Boot
  initTheme();
  populateLanguages();
  updateProviderBadge();
  updateCharCount();
  renderHistory();
  bindEvents();
})();
