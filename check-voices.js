// check-voices.js - tests which languages have online voice support.
// Run with:  node check-voices.js
const LANGS = {
  af:'Afrikaans', sq:'Albanian', am:'Amharic', ar:'Arabic', hy:'Armenian', az:'Azerbaijani',
  eu:'Basque', be:'Belarusian', bn:'Bengali', bs:'Bosnian', bg:'Bulgarian', ca:'Catalan',
  ceb:'Cebuano', 'zh-CN':'Chinese (Simplified)', 'zh-TW':'Chinese (Traditional)', co:'Corsican',
  hr:'Croatian', cs:'Czech', da:'Danish', nl:'Dutch', en:'English', eo:'Esperanto', et:'Estonian',
  tl:'Filipino', fi:'Finnish', fr:'French', fy:'Frisian', gl:'Galician', ka:'Georgian', de:'German',
  el:'Greek', gu:'Gujarati', ht:'Haitian Creole', ha:'Hausa', haw:'Hawaiian', iw:'Hebrew',
  hi:'Hindi', hmn:'Hmong', hu:'Hungarian', is:'Icelandic', ig:'Igbo', id:'Indonesian',
  ga:'Irish', it:'Italian', ja:'Japanese', jw:'Javanese', kn:'Kannada', kk:'Kazakh', km:'Khmer',
  ko:'Korean', ku:'Kurdish', ky:'Kyrgyz', lo:'Lao', la:'Latin', lv:'Latvian', lt:'Lithuanian',
  lb:'Luxembourgish', mk:'Macedonian', mg:'Malagasy', ms:'Malay', ml:'Malayalam', mt:'Maltese',
  mi:'Maori', mr:'Marathi', mn:'Mongolian', my:'Myanmar (Burmese)', ne:'Nepali', no:'Norwegian',
  ny:'Nyanja (Chichewa)', ps:'Pashto', fa:'Persian', pl:'Polish', pt:'Portuguese', pa:'Punjabi',
  ro:'Romanian', ru:'Russian', sm:'Samoan', gd:'Scots Gaelic', sr:'Serbian', st:'Sesotho',
  sn:'Shona', sd:'Sindhi', si:'Sinhala', sk:'Slovak', sl:'Slovenian', so:'Somali', es:'Spanish',
  su:'Sundanese', sw:'Swahili', sv:'Swedish', tg:'Tajik', ta:'Tamil', te:'Telugu', th:'Thai',
  tr:'Turkish', uk:'Ukrainian', ur:'Urdu', uz:'Uzbek', vi:'Vietnamese', cy:'Welsh', xh:'Xhosa',
  yi:'Yiddish', yo:'Yoruba', zu:'Zulu'
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function hasVoice(code) {
  const params = new URLSearchParams({ ie: 'UTF-8', q: 'hello', tl: code, client: 'tw-ob' });
  try {
    const res = await fetch(`https://translate.google.com/translate_tts?${params}`, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    const size = (await res.arrayBuffer()).byteLength;
    return res.ok && size > 100;
  } catch {
    return false;
  }
}

(async () => {
  const working = [], missing = [];
  for (const [code, name] of Object.entries(LANGS)) {
    const ok = await hasVoice(code);
    (ok ? working : missing).push(`${name} (${code})`);
    process.stdout.write(ok ? '.' : 'x');
    await sleep(300);   // go slowly so we are not blocked
  }
  console.log('\n\nVOICE WORKS (' + working.length + '):\n' + working.join(', '));
  console.log('\nNO VOICE (' + missing.length + '):\n' + missing.join(', '));
})();