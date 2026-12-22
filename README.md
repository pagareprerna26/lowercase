# LinguaFlow — Language Translation Tool

A clean, responsive web-based **Language Translation Tool** built with **HTML, CSS, and JavaScript** for Internship **Task 1**.

## Features

- **Source & Target Language Selection** — Supports 25+ global and Indian languages (English, Marathi, Hindi, Gujarati, Tamil, Telugu, Bengali, Kannada, Malayalam, Punjabi, Urdu, Spanish, French, German, Italian, Portuguese, Russian, Arabic, Chinese, Japanese, Korean, and more) plus **Auto-Detect**.
- **Real-Time Translation API Integration** —
  - **MyMemory Translation API** (default, free, works immediately with no API key required; automatically splits longer text into safe chunks).
  - **Google Cloud Translation API v2** (optional, configurable from the Settings modal).
  - **Microsoft Translator Text API v3** (optional, configurable from the Settings modal).
- **Clear Translated Output** — Dual-pane layout with loading spinner, detected language badge, character counter, and error handling.
- **Usability Features** —
  - One-click **Copy** button for both source and translated text.
  - **Text-to-Speech (Listen)** powered by the browser Web Speech API.
  - **Swap Languages** button (swaps both languages and text).
  - **Paste** & **Clear** buttons, quick sample phrases, and `Ctrl + Enter` shortcut.
  - **Recent Translation History** saved in `localStorage`.
  - **Dark / Light Mode** toggle.
  - Fully **responsive** for desktop and mobile screens.

## Project Structure

```text
language-translation-tool/
├── index.html   # UI structure and Settings modal
├── style.css    # Responsive styles and light/dark theme variables
├── script.js    # API calls, chunking, copy, text-to-speech, and history
├── .gitignore   # Ignores OS/editor junk files
└── README.md    # Project documentation
```

## How to Run Locally

No build tools or dependencies are required.

1. Open `index.html` directly in any modern browser (Chrome, Edge, Firefox), **or**
2. Use the **Live Server** extension in VS Code to open `index.html`.
3. Type text, choose source and target languages, and click **Translate** (or press `Ctrl + Enter`).

## Optional: Using Google Translate or Microsoft Translator API

1. Click the **Settings (gear)** icon in the top-right corner.
2. Select **Google Cloud Translation API v2** or **Microsoft Translator Text API v3**.
3. Enter your API key (and region for Microsoft Translator) and click **Save Settings**.
4. Keys are stored only in your browser's `localStorage` and are never committed to GitHub.

> **Note:** An active internet connection is required to reach the translation APIs.
