// script.js - frontend logic for the Language Translator
const LANGUAGES = {
  af: 'Afrikaans', sq: 'Albanian', am: 'Amharic', ar: 'Arabic', hy: 'Armenian',
  az: 'Azerbaijani', eu: 'Basque', be: 'Belarusian', bn: 'Bengali', bs: 'Bosnian',
  bg: 'Bulgarian', ca: 'Catalan', ceb: 'Cebuano', 'zh-CN': 'Chinese (Simplified)',
  'zh-TW': 'Chinese (Traditional)', co: 'Corsican', hr: 'Croatian', cs: 'Czech',
  da: 'Danish', nl: 'Dutch', en: 'English', eo: 'Esperanto', et: 'Estonian',
  tl: 'Filipino', fi: 'Finnish', fr: 'French', fy: 'Frisian', gl: 'Galician',
  ka: 'Georgian', de: 'German', el: 'Greek', gu: 'Gujarati', ht: 'Haitian Creole',
  ha: 'Hausa', haw: 'Hawaiian', iw: 'Hebrew', hi: 'Hindi', hmn: 'Hmong',
  hu: 'Hungarian', is: 'Icelandic', ig: 'Igbo', id: 'Indonesian', ga: 'Irish',
  it: 'Italian', ja: 'Japanese', jw: 'Javanese', kn: 'Kannada', kk: 'Kazakh',
  km: 'Khmer', ko: 'Korean', ku: 'Kurdish', ky: 'Kyrgyz', lo: 'Lao', la: 'Latin',
  lv: 'Latvian', lt: 'Lithuanian', lb: 'Luxembourgish', mk: 'Macedonian',
  mg: 'Malagasy', ms: 'Malay', ml: 'Malayalam', mt: 'Maltese', mi: 'Maori',
  mr: 'Marathi', mn: 'Mongolian', my: 'Myanmar (Burmese)', ne: 'Nepali',
  no: 'Norwegian', ny: 'Nyanja (Chichewa)', ps: 'Pashto', fa: 'Persian',
  pl: 'Polish', pt: 'Portuguese', pa: 'Punjabi', ro: 'Romanian', ru: 'Russian',
  sm: 'Samoan', gd: 'Scots Gaelic', sr: 'Serbian', st: 'Sesotho', sn: 'Shona',
  sd: 'Sindhi', si: 'Sinhala', sk: 'Slovak', sl: 'Slovenian', so: 'Somali',
  es: 'Spanish', su: 'Sundanese', sw: 'Swahili', sv: 'Swedish', tg: 'Tajik',
  ta: 'Tamil', te: 'Telugu', th: 'Thai', tr: 'Turkish', uk: 'Ukrainian',
  ur: 'Urdu', uz: 'Uzbek', vi: 'Vietnamese', cy: 'Welsh', xh: 'Xhosa',
  yi: 'Yiddish', yo: 'Yoruba', zu: 'Zulu'
};
// Languages with no online voice (result of check-voices.js). Marked with 🔇 in the dropdown.
const NO_ONLINE_VOICE = new Set([
  'hy','az','be','ceb','co','eo','fy','ka','ht','haw','hmn','ig','ga','kk','ku','ky','lo','lb','mk',
  'mg','mt','mi','mn','ny','ps','fa','sm','gd','st','sn','sd','sl','so','tg','uz','xh','yi','yo','zu'
]);

const $ = (id) => document.getElementById(id);
const sourceLang = $('sourceLang'), targetLang = $('targetLang');
const inputText = $('inputText'), outputText = $('outputText');
const charCount = $('charCount'), message = $('message'), loader = $('loader');
const translateBtn = $('translateBtn');
const pronunciationBox = $('pronunciation');

// Show or hide the pronunciation (romanized text) box
function setPronunciation(text, approximate = false) {
  pronunciationBox.textContent = text || '';
  pronunciationBox.dataset.approximate = approximate ? 'true' : 'false';
  pronunciationBox.hidden = !text;
}

// Fill dropdowns
const autoDetectOption = new Option('Auto Detect', 'Autodetect');
sourceLang.add(autoDetectOption);
for (const [code, name] of Object.entries(LANGUAGES)) {
  sourceLang.add(new Option(name, code));
  targetLang.add(new Option(name + (NO_ONLINE_VOICE.has(code) ? ' 🔇' : ''), code));
}
sourceLang.value = 'Autodetect';
targetLang.value = 'hi';

function showDetectedLanguage(name = '') {
  autoDetectOption.textContent = name ? `Auto Detect (${name})` : 'Auto Detect';
}

function showMessage(text, type = '') {
  message.textContent = text;
  message.className = 'message ' + type;
}
function setLoading(isLoading) {
  loader.hidden = !isLoading;
  translateBtn.disabled = isLoading;
  translateBtn.textContent = isLoading ? 'Translating...' : 'Translate';
}

// Character counter
inputText.addEventListener('input', () => {
  charCount.textContent = inputText.value.length;
  showDetectedLanguage();
});
sourceLang.addEventListener('change', () => {
  if (sourceLang.value !== 'Autodetect') showDetectedLanguage();
});

// Translate
async function translate() {
  if (translateBtn.disabled) return;   // ignore Enter while a translation is running
  const text = inputText.value.trim();
  if (!text) return showMessage('Please enter some text to translate.', 'error');
  if (sourceLang.value === targetLang.value) return showMessage('Source and target languages must be different.', 'error');

  showMessage('');
  outputText.value = '';
  setPronunciation('');
  setLoading(true);
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        source: sourceLang.value,
        target: targetLang.value,
        needPronunciation: NO_ONLINE_VOICE.has(targetLang.value)
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Translation failed.');
    outputText.value = data.translation;
    setPronunciation(data.pronunciation, data.pronunciationApproximate);

    // Auto Detect: tell the user which language was found
    const detectedCode = sourceLang.value === 'Autodetect' ? data.detected : '';
    const detectedName = detectedCode ? (LANGUAGES[detectedCode] || detectedCode) : '';
    showDetectedLanguage(detectedName);
    if (detectedCode && detectedCode.toLowerCase() === targetLang.value.toLowerCase()) {
      // The text is already in the target language, so the output looks the same as the input
      showMessage(`Your text is already in ${detectedName}. Choose a different target language.`, 'error');
    } else {
      let note = 'Translation complete!';
      if (detectedName) note += ` Detected language: ${detectedName}.`;
      if (NO_ONLINE_VOICE.has(targetLang.value)) {
        note += data.pronunciation
          ? ' No voice for this language, so a pronunciation guide is shown.'
          : ' Voice may not be available for this language.';
      }
      showMessage(note, 'success');
    }
  } catch (err) {
    showMessage(err.message === 'Failed to fetch' ? 'Cannot reach the server. Is it running?' : err.message, 'error');
  } finally {
    setLoading(false);
  }
}
translateBtn.addEventListener('click', translate);

// Enter = translate, Shift+Enter = new line
inputText.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    translate();
  }
});

// Swap languages (and texts)
$('swapBtn').addEventListener('click', () => {
  const oldSource = sourceLang.value, oldTarget = targetLang.value;
  if (oldSource === 'Autodetect') {
    sourceLang.value = oldTarget;
    targetLang.value = oldTarget === 'en' ? 'hi' : 'en';
  } else {
    sourceLang.value = oldTarget;
    targetLang.value = oldSource;
  }
  showDetectedLanguage();
  [inputText.value, outputText.value] = [outputText.value, inputText.value];
  setPronunciation('');
  charCount.textContent = inputText.value.length;
});

// Copy translation
$('copyBtn').addEventListener('click', async () => {
  if (!outputText.value) return showMessage('Nothing to copy yet.', 'error');
  try {
    await navigator.clipboard.writeText(outputText.value);
  } catch {
    outputText.select();
    document.execCommand('copy');
  }
  showMessage('Translation copied to clipboard!', 'success');
});

// ----- Text to speech -----
let currentAudio = null;
let stopRequested = false;

// Split long text into small pieces (the speech service accepts about 200 characters at a time)
function splitText(text, max = 150) {
  const chunks = [];
  for (const sentence of text.split(/(?<=[.!?।。！？])\s*/)) {
    for (let i = 0; i < sentence.length; i += max) chunks.push(sentence.slice(i, i + max));
  }
  return chunks.filter(c => c.trim());
}

// Option 1: online speech (supports many languages), played piece by piece
async function speakOnline(text, lang) {
  for (const chunk of splitText(text)) {
    if (stopRequested) return;
    await new Promise((resolve, reject) => {
      currentAudio = new Audio(`/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(chunk)}`);
      currentAudio.onended = resolve;
      currentAudio.onerror = () => reject(new Error('Online speech failed'));
      currentAudio.play().catch(reject);
    });
  }
}

// Option 2: browser voices (fallback)
function speakInBrowser(text, lang) {
  if (!('speechSynthesis' in window)) throw new Error('Speech is not supported in this browser.');
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  speechSynthesis.speak(utterance);
}

function stopSpeech() {
  stopRequested = true;
  if (currentAudio) currentAudio.pause();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

$('speakBtn').addEventListener('click', async () => {
  const text = outputText.value;
  if (!text) return showMessage('Translate something first, then listen.', 'error');
  stopSpeech();
  stopRequested = false;
  try {
    await speakOnline(text, targetLang.value);
  } catch {
    if (stopRequested) return;
    // Online voice failed. Try the browser's own voices.
    const base = targetLang.value.split('-')[0].toLowerCase();
    const voices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : [];
    // An empty list usually means voices have not loaded yet, so we still try.
    const browserHasVoice = voices.length === 0 || voices.some(v => v.lang.toLowerCase().startsWith(base));
    if (!browserHasVoice) {
      return showMessage('Voice is not available for this language.', 'error');
    }
    try {
      speakInBrowser(text, targetLang.value);
    } catch (err) {
      showMessage(err.message, 'error');
    }
  }
});
$('stopBtn').addEventListener('click', stopSpeech);

// ----- Voice input (speech to text) -----
// Works in Google Chrome. The browser sends the audio to its speech service to get the text.
const micBtn = $('micBtn');
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let listening = false;

// A few language codes differ between this app and the browser's speech recognition
const SPEECH_LANG = { iw: 'he', jw: 'jv', tl: 'fil' };

function setMicState(on) {
  listening = on;
  micBtn.classList.toggle('listening', on);
  micBtn.textContent = on ? '⏹ Stop Mic' : '🎤 Speak';
}

if (!SpeechRecognition) {
  micBtn.disabled = true;
  micBtn.title = 'Voice input is not supported in this browser. Please use Google Chrome.';
} else {
  micBtn.addEventListener('click', () => {
    if (listening) { recognition.stop(); return; }
    stopSpeech();   // do not listen to our own speech

    recognition = new SpeechRecognition();
    // With Auto Detect the browser cannot guess, so it uses your browser language.
    recognition.lang = sourceLang.value === 'Autodetect'
      ? navigator.language
      : (SPEECH_LANG[sourceLang.value] || sourceLang.value);
    recognition.interimResults = true;   // show words while you speak
    recognition.continuous = false;      // stop after you finish a sentence
    let hadError = false;

    // Safety timer: stop the microphone by itself if the browser does not
    let stopTimer = null;
    const stopAfter = (ms) => {
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => recognition.stop(), ms);
    };

    recognition.onstart = () => {
      setMicState(true);
      stopAfter(8000);   // nobody spoke for 8 seconds: stop
      showMessage(sourceLang.value === 'Autodetect'
        ? 'Listening... For best results, choose your spoken language as the source.'
        : 'Listening... speak now.');
    };

    recognition.onresult = (event) => {
      let spoken = '';
      for (let i = 0; i < event.results.length; i++) spoken += event.results[i][0].transcript;
      inputText.value = spoken.slice(0, 500);
      charCount.textContent = inputText.value.length;
      stopAfter(2000);   // stop 2 seconds after the last word
    };

    recognition.onerror = (event) => {
      hadError = true;
      const messages = {
        'not-allowed': 'Microphone permission was denied. Allow the microphone in your browser and try again.',
        'no-speech': 'No speech detected. Please try again.',
        'audio-capture': 'No microphone found.',
        'network': 'Voice input needs an internet connection.',
        'language-not-supported': 'Voice input is not supported for this language.'
      };
      showMessage(messages[event.error] || 'Voice input error: ' + event.error, 'error');
    };

    recognition.onend = () => {
      clearTimeout(stopTimer);
      setMicState(false);
      if (!hadError && inputText.value.trim()) translate();   // translate what was spoken
    };

    recognition.start();
  });
}

// Clear
$('clearBtn').addEventListener('click', () => {
  inputText.value = ''; outputText.value = ''; charCount.textContent = 0;
  showDetectedLanguage();
  setPronunciation('');
  stopSpeech();
  showMessage('');
});