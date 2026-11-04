// server.js - Express backend: serves the frontend, translates text, and provides speech audio.
require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ----- Translation provider 1: Google (more accurate) -----
// Returns { translation, pronunciation, detected }. Pronunciation is the romanized (English-letter)
// reading of the translation, so users can read languages that have no voice.
async function googleTranslate(text, source, target) {
  const params = new URLSearchParams({
    client: 'gtx',
    sl: source === 'Autodetect' ? 'auto' : source,
    tl: target,
    q: text
  });
  params.append('dt', 't');    // translated text
  params.append('dt', 'rm');   // romanization (pronunciation)
  const res = await fetch(`https://translate.googleapis.com/translate_a/single?${params}`);
  if (!res.ok) throw new Error(`Google responded with status ${res.status}`);
  const data = await res.json();
  const parts = data[0] || [];
  const translation = parts.map(part => part[0]).filter(Boolean).join('');

  // Romanization parts have no translated text (part[0] is null) and carry the reading at index 2.
  let pronunciation = parts.filter(part => !part[0] && part[2]).map(part => part[2]).join(' ');
  // Only keep it when the translation uses a non-Latin script (otherwise it is already readable).
  const hasNonLatin = /[^\p{Script=Latin}\p{N}\p{P}\p{Z}\p{S}]/u.test(translation);
  if (!hasNonLatin) pronunciation = '';
  // Google reports the language it detected as a code (for example "en" or "hi")
  const detected = typeof data[2] === 'string' ? data[2] : '';
  return { translation, pronunciation, detected };
}

// ----- Translation provider 2: MyMemory (fallback) -----
async function myMemoryTranslate(text, source, target) {
  const params = new URLSearchParams({ q: text, langpair: `${source}|${target}` });
  if (process.env.MYMEMORY_EMAIL) params.append('de', process.env.MYMEMORY_EMAIL);
  const res = await fetch(`https://api.mymemory.translated.net/get?${params}`);
  if (!res.ok) throw new Error(`MyMemory responded with status ${res.status}`);
  const data = await res.json();
  if (Number(data.responseStatus) !== 200) throw new Error(data.responseDetails || 'MyMemory failed');
  let translation = data.responseData && data.responseData.translatedText;
  if (!translation || !translation.trim()) {
    const match = (data.matches || []).find(m => m.translation && m.translation.trim());
    translation = match ? match.translation : '';
  }
  return translation;
}

// POST /api/translate  { text, source, target }
app.post('/api/translate', async (req, res) => {
  const { text, source = 'Autodetect', target } = req.body || {};

  if (typeof text !== 'string' || !text.trim()) return res.status(400).json({ error: 'Please enter some text to translate.' });
  if (text.length > 500)     return res.status(400).json({ error: 'Text is too long (max 500 characters).' });
  if (!target)               return res.status(400).json({ error: 'Please choose a target language.' });

  let translation = '', pronunciation = '', detected = '';
  try {
    ({ translation, pronunciation, detected } = await googleTranslate(text, source, target));
  } catch (err) {
    console.error('Google failed, trying MyMemory:', err.message);
    try {
      translation = await myMemoryTranslate(text, source, target);
    } catch (err2) {
      console.error('MyMemory failed:', err2.message);
      return res.status(502).json({ error: 'Could not reach the translation service. Please try again.' });
    }
  }

  if (!translation || !translation.trim()) {
    return res.status(404).json({ error: 'No translation found. Please check your spelling and try again.' });
  }
  res.json({ translation, pronunciation, detected });
});

// GET /api/tts?text=...&lang=hi  -> returns MP3 audio of the text
app.get('/api/tts', async (req, res) => {
  const { text, lang } = req.query;
  if (!text || !lang) return res.status(400).send('Missing text or lang');
  const params = new URLSearchParams({ ie: 'UTF-8', q: String(text).slice(0, 200), tl: lang, client: 'tw-ob' });
  try {
    const audioRes = await fetch(`https://translate.google.com/translate_tts?${params}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    if (!audioRes.ok) throw new Error(`TTS status ${audioRes.status}`);
    res.set('Content-Type', 'audio/mpeg');
    res.send(Buffer.from(await audioRes.arrayBuffer()));
  } catch (err) {
    console.error('TTS error:', err.message);
    res.status(502).send('Speech service unavailable');
  }
});

app.listen(PORT, () => console.log(`Language Translator running at http://localhost:${PORT}`));