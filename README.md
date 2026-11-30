# 🌐 Language Translator

A responsive web application that translates text between **104 languages**. It supports automatic language detection, voice input, text-to-speech and a pronunciation guide. This README explains the project and also walks through the code file by file.

> Developed for Internship Project

---

## 📌 Table of Contents

1. [Features](#-features)
2. [Tech Stack](#-tech-stack)
3. [Project Structure](#-project-structure)
4. [Installation and Setup](#-installation-and-setup)
5. [How the App Works](#-how-the-app-works)
6. [Code Explanation](#-code-explanation)
7. [API Reference](#-api-reference)
8. [Configuration](#-configuration)
9. [Privacy](#-privacy)
10. [Limitations](#-limitations)
11. [Troubleshooting](#-troubleshooting)
12. [Future Improvements](#-future-improvements)

---

## ✨ Features

- Translate text between 104 languages
- **Auto Detect** source language, with the detected language shown in the source dropdown after translating
- **Swap Languages** button (also swaps the text)
- **Copy Translation** to the clipboard
- **Clear** button to reset everything
- Character counter with a 500 character limit
- **Listen** (text-to-speech) and **Stop Speech** buttons
- **Speak** button for voice input (Google Chrome)
- **Pronunciation guide** (romanized text) for translations in non-Latin scripts
- 🔇 mark in the target list for languages that have no online voice
- **Enter** key translates, **Shift + Enter** adds a new line
- Loading animation and clear error messages
- Responsive layout for desktop, tablet and mobile

---

## 🛠️ Tech Stack

| Part | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express |
| Translation | Google Translate public endpoint, with MyMemory API as a fallback |
| Text-to-speech | Google online speech service, with the browser's built-in voices as a fallback |
| Voice input | Browser Web Speech API (`SpeechRecognition`) |

---

## 📁 Project Structure

```
language-translator/
├── public/                  # Frontend (served to the browser)
│   ├── index.html           # Page layout
│   ├── style.css            # Styling and responsive design
│   └── script.js            # Frontend logic
├── server.js                # Backend: translation and speech routes
├── check-voices.js          # Optional tool: tests which languages have online voice
├── package.json             # Project info and dependencies
├── package-lock.json        # Exact dependency versions
├── .env.example             # Example configuration file
├── .gitignore               # Files that Git ignores (node_modules, .env)
└── README.md                # This file
```

---

## 🚀 Installation and Setup

**Requirements:** [Node.js](https://nodejs.org) 18 or newer, an internet connection, and Google Chrome (needed only for voice input).

**1. Get the project** (Download ZIP from GitHub, or clone it):

```bash
git clone <repository-url>
```

**2. Open the folder that contains `package.json`:**

```bash
cd language-translator
```

**3. Install dependencies** (first time only):

```bash
npm install
```

**4. (Optional) Create the configuration file:**

```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

**5. Start the server:**

```bash
npm start
```

You should see `Language Translator running at http://localhost:3000`.

**6. Open http://localhost:3000 in your browser.**

> ⚠️ Do not open `index.html` by double-clicking it. The backend is required, so always use `npm start`.

Press **Ctrl + C** in the terminal to stop the server.

---

## 🔄 How the App Works

```
Browser (public/)                 Express server (server.js)              Online services
─────────────────                 ──────────────────────────              ───────────────
User types or speaks
        │
  [Translate] ── POST /api/translate ──▶ validate input
                                         ├─▶ Google Translate ───────────▶ translation
                                         └─▶ (if Google fails) MyMemory ─▶ translation
        ◀── { translation, pronunciation, detected } ──┘

  [Listen]    ── GET /api/tts?text=&lang= ─▶ Google speech ─────────────▶ MP3 audio
        ◀── audio is played in the browser
        (if online voice fails, the browser's own voice is used)

  [Speak]     ── browser Web Speech API ───────────────────────────────▶ spoken words → text
```

The browser never talks to the translation services directly. It always goes through the Express server.

---

## 🧩 Code Explanation

### `server.js` (backend)

| Part | What it does |
|---|---|
| `require('dotenv').config()` | Loads settings from `.env` (for example `PORT`). |
| `express.static('public')` | Serves the frontend files, so opening `http://localhost:3000` shows the app. |
| `express.json()` | Lets the server read JSON sent by the browser. |
| `googleTranslate()` | Calls Google's translate endpoint. Sends the text, source (`auto` for Auto Detect) and target. Asks for two things: the translated text (`dt=t`) and the romanized reading (`dt=rm`). If Google reports low-confidence Latin-script Hindi for text containing clear English words, it retries as English to avoid treating English as Hinglish. It returns the translation, pronunciation and detected language code. |
| Pronunciation fallback | Voice-unavailable targets use Google's romanization when available. For Latin-script translations without romanization, the local phonemizer creates an approximate English-style sound-out; the UI labels it as approximate. |
| Pronunciation filter | The romanized text is kept only if the translation uses a non-Latin script. For Latin-script languages the text is already readable. |
| `myMemoryTranslate()` | Backup provider. Used only if Google fails. |
| `POST /api/translate` | Checks the input (must be text, not empty, at most 500 characters, target language required). Tries Google first, then MyMemory. Returns `{ translation, pronunciation, pronunciationApproximate, detected }`. |
| `GET /api/tts` | Fetches an MP3 of the text from Google's speech service and sends it to the browser. The text is cut to 200 characters per request. |
| `app.listen(PORT)` | Starts the server on port 3000 (or the `PORT` from `.env`). |

**HTTP status codes used:** `400` bad input, `404` no translation found, `502` an online service could not be reached.

### `public/index.html` (layout)

The page has a card with these parts. The `id` values are used by `script.js`.

| Element | `id` |
|---|---|
| Source and target language dropdowns | `sourceLang`, `targetLang` |
| Swap button | `swapBtn` |
| Input box and character counter | `inputText`, `charCount` |
| Output box and loading dots | `outputText`, `loader` |
| Pronunciation line (hidden until needed) | `pronunciation` |
| Message line (errors and success) | `message` |
| Buttons | `translateBtn`, `micBtn`, `copyBtn`, `speakBtn`, `stopBtn`, `clearBtn` |

### `public/style.css` (design)

- Animated gradient background and a white card layout.
- Hover effect on buttons (they lift slightly and get a shadow).
- Three bouncing dots for the loading animation.
- The Speak button pulses while the microphone is listening.
- A media query at 700px stacks the two boxes and the buttons on small screens.

### `public/script.js` (frontend logic)

| Function / block | What it does |
|---|---|
| `LANGUAGES` | List of 104 language codes and names. Fills both dropdowns. |
| `NO_ONLINE_VOICE` | Languages with no online voice (found with `check-voices.js`). They get a 🔇 mark in the target list. |
| `showMessage()` | Shows a green success or red error message. |
| `setLoading()` | Shows the loading dots and disables the Translate button while waiting. |
| `translate()` | Checks the input, sends it to `/api/translate`, then shows the translation, the pronunciation and the detected language in the Auto Detect source option. For voice-unavailable target languages, it requests a pronunciation fallback if Google has none. The option remains set to Auto Detect, and its detected label resets when the input changes. It ignores extra clicks while a translation is running. If the detected language equals the target, it tells the user to choose a different target. |
| Enter shortcut | **Enter** calls `translate()`. **Shift + Enter** adds a new line. |
| Swap button | Swaps the two languages and the two texts. With Auto Detect it uses the old target as the new source. |
| Copy button | Copies the translation with the Clipboard API. |
| `splitText()` | Splits long text into pieces of about 150 characters, because the speech service accepts short text. |
| `speakOnline()` | Plays the pieces one after another using `/api/tts`. |
| `speakInBrowser()` | Fallback that uses the voices built into the browser or operating system. |
| `stopSpeech()` | Stops both the online audio and the browser voice. |
| Listen button | Tries online speech first, then the browser voice. Shows a message if no voice is available. |
| Voice input | Uses `SpeechRecognition`. The spoken language is the selected source language. Words appear while you speak. The microphone stops 2 seconds after the last word, or after 8 seconds of silence, and the text is then translated automatically. Clear messages are shown for permission, network and language errors. |
| Clear button | Clears both boxes, the counter, the pronunciation and stops any speech. |

### `check-voices.js` (optional tool)

Run `node check-voices.js`. It asks Google's speech service for a short sample in every language and prints which languages have a voice. The result (65 with voice, 39 without) is the source of the `NO_ONLINE_VOICE` list.

---

## 🔌 API Reference

### `POST /api/translate`

Request body:

```json
{ "text": "Good morning, how are you?", "source": "Autodetect", "target": "st", "needPronunciation": true }
```

Response:

```json
{ "translation": "...", "pronunciation": "...", "pronunciationApproximate": true, "detected": "en" }
```

`needPronunciation` requests an English-letter fallback for Latin-script output when Google's romanization is unavailable. `pronunciationApproximate` marks this English-style sound-out as approximate. `pronunciation` is empty when no guide is available; `detected` is the language code Google found.

### `GET /api/tts?text=Hello&lang=en`

Returns an MP3 audio of the text.

---

## ⚙️ Configuration

The app works without any configuration. These optional settings go in a `.env` file.

| Variable | Description | Default |
|---|---|---|
| `PORT` | Port the server runs on | `3000` |
| `MYMEMORY_EMAIL` | Optional email that raises the free daily limit of the MyMemory fallback | empty |

`.env` is listed in `.gitignore`, so it is never uploaded to GitHub. **Never commit API keys or secrets.**

---

## 🔒 Privacy

- Your text is sent to online services (Google, and MyMemory if Google fails) to be translated and spoken.
- For voice input, Chrome sends your audio to its online speech service to get the text.
- The app itself does not record, store or log your text or audio.
- Do not translate or speak private or confidential information.

---

## ⚠️ Limitations

- The app uses **free public endpoints** intended for learning and demo use. They are not officially guaranteed and can change, slow down or be blocked at any time.
- Each translation is limited to **500 characters**.
- Online speech works for **65 of the 104 languages**. For the rest, the browser's built-in voice is tried, and a pronunciation guide is shown when Google provides one.
- Voice input works in **Google Chrome**. It is not available in Firefox.
- Hindi written in English letters (Hinglish) is not detected as Hindi. Write it in Devanagari or use the Speak button.
- For production use, switch to the official Google Cloud Translation API and keep its key in `.env`.

---

## 🩺 Troubleshooting

| Problem | Solution |
|---|---|
| `This site can't be reached` | The server is not running. Run `npm start` and keep the terminal open. |
| `EADDRINUSE: address already in use :::3000` | Another server uses port 3000. Stop it with **Ctrl + C**, or set `PORT=3001` in `.env` and open `http://localhost:3001`. |
| `Cannot find module` or `package.json not found` | You are in the wrong folder. Go to the folder that contains `package.json`, then run `npm install`. |
| Translation shows an error | Check your internet connection and try a clear sentence. |
| No sound on Listen | That language may have no available voice. Try another language, or install a voice in Windows Speech settings. |
| Speak button is disabled | Your browser does not support voice input. Use Google Chrome. |
| Output looks the same as the input | The text is already in the target language. Choose a different target language. |
| Changes in `script.js` or `style.css` do not show | Hard refresh with **Ctrl + F5**. Changes in `server.js` need a server restart. |

---


## 📄 License

This project was created for educational purposes as part of an internship.

---

*Developed for Internship Project*