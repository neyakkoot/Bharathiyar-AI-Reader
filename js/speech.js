// ==========================================
// 3. தமிழ் ஒலி வாசிப்பு (TTS) & குரல்வழி உரையாடல் - செல்பேசி & கணினி பதிப்பு (speech.js)
// ==========================================
let isSpeaking = false;
let speechChunks = [];
let currentChunkIndex = 0;
let activeCardSpeakBtn = null;
let recognition = null;
let isListening = false;
let handsFreeVoiceMode = false;
let cachedVoices = [];

function refreshVoicesList() {
  if ('speechSynthesis' in window) {
    cachedVoices = window.speechSynthesis.getVoices() || [];
  }
  return cachedVoices;
}

if ('speechSynthesis' in window) {
  refreshVoicesList();
  window.speechSynthesis.onvoiceschanged = refreshVoicesList;
}

function getTamilVoices() {
  const voices = refreshVoicesList();
  return voices.filter(v =>
    (v.lang && v.lang.toLowerCase().includes('ta')) ||
    (v.name && (v.name.toLowerCase().includes('tamil') || v.name.includes('தமிழ்')))
  );
}

function classifyTamilVoice(gender) {
  const taVoices = getTamilVoices();
  const allVoices = refreshVoicesList();

  if (taVoices.length === 0) {
    // செல்பேசியில் பிரத்யேகத் தமிழ்க் குரல் இல்லையெனில் இந்திய ஆங்கிலம்/இயல்புநிலைக் குரலைப் பயன்படுத்துதல்
    const fallbackVoice = allVoices.find(v => v.lang && v.lang.toLowerCase().includes('in')) || allVoices[0] || null;
    return {
      voice: fallbackVoice,
      lang: fallbackVoice ? fallbackVoice.lang : 'ta-IN',
      pitch: gender === 'female' ? 1.2 : 0.85,
      rate: 0.95
    };
  }

  const femaleKeywords = ['female', 'woman', 'girl', 'pallavi', 'shruti', 'lekha', 'heera', 'kalpana', 'vani', 'geetha', 'priya', 'ananya', 'neerja', 'swara', 'tamil', 'தமிழ்'];
  const maleKeywords = ['male', 'man', 'boy', 'valluvar', 'ravi', 'hemant', 'prabhat', 'karthik', 'surya', 'kumar', 'madhur'];

  if (gender === 'female') {
    const exactFemale = taVoices.find(v => {
      const n = v.name.toLowerCase();
      return femaleKeywords.some(k => n.includes(k)) && !maleKeywords.some(m => n.includes(m));
    });
    const chosen = exactFemale || taVoices[0];
    return { voice: chosen, lang: chosen.lang || 'ta-IN', pitch: 1.08, rate: 0.98 };
  } else {
    const exactMale = taVoices.find(v => {
      const n = v.name.toLowerCase();
      return maleKeywords.some(k => n.includes(k)) && !femaleKeywords.some(f => n.includes(f));
    });
    const chosen = exactMale || taVoices[taVoices.length - 1] || taVoices[0];
    return { voice: chosen, lang: chosen.lang || 'ta-IN', pitch: 0.78, rate: 0.94 };
  }
}

function getSelectedTamilVoiceConfig() {
  const genderEl = document.getElementById('voiceGender');
  const gender = genderEl ? genderEl.value : 'female';
  return classifyTamilVoice(gender);
}

function unlockMobileSpeechEngine() {
  if (!('speechSynthesis' in window)) return;
  try {
    // செல்பேசி உலாவிகளில் ஒலிப் பூட்டைத் திறக்கச் சிறிய வெற்று ஒலி
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch (e) {}
}

function onVoiceGenderChange() {
  const genderEl = document.getElementById('voiceGender');
  const gender = genderEl ? genderEl.value : 'female';
  if (isSpeaking) {
    const wasCard = Boolean(activeCardSpeakBtn);
    const prevBtn = activeCardSpeakBtn;
    stopSpeaking();
    if (!wasCard) {
      toggleSpeak();
    } else if (prevBtn) {
      prevBtn.click();
    }
    return;
  }
  const label = gender === 'female' ? 'பெண் குரல் தேர்ந்தெடுக்கப்பட்டுள்ளது.' : 'ஆண் குரல் தேர்ந்தெடுக்கப்பட்டுள்ளது.';
  speakSystemFeedback(label, false);
}

function speakSystemFeedback(text, autoListenAfter = false, onDoneCallback = null) {
  if (!('speechSynthesis' in window)) {
    if (autoListenAfter && handsFreeVoiceMode) startVoiceRecognition(true);
    return;
  }
  unlockMobileSpeechEngine();
  window.speechSynthesis.cancel();

  const cfg = getSelectedTamilVoiceConfig();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = cfg.lang || 'ta-IN';
  if (cfg.voice) utt.voice = cfg.voice;
  utt.pitch = cfg.pitch;
  utt.rate = cfg.rate;

  let finished = false;
  const finishHandler = () => {
    if (finished) return;
    finished = true;
    if (onDoneCallback) onDoneCallback();
    if (autoListenAfter && handsFreeVoiceMode) {
      setTimeout(() => startVoiceRecognition(true), 300);
    }
  };

  utt.onend = finishHandler;
  utt.onerror = finishHandler;

  // சில செல்பேசிகளில் onend நிகழ்வு வராமல் போனால் பாதுகாப்பு நேரக்கட்டுப்பாடு
  const fallbackMs = Math.min(12000, Math.max(2500, text.length * 85));
  setTimeout(() => {
    if (!finished && !window.speechSynthesis.speaking) {
      finishHandler();
    }
  }, fallbackMs);

  window.speechSynthesis.speak(utt);
}

function toggleSpeak() {
  if (!('speechSynthesis' in window)) {
    alert('உங்கள் உலாவியில் குரல் வாசிப்பு (Text-to-Speech) வசதி இல்லை.');
    return;
  }
  if (isSpeaking) {
    stopSpeaking();
    return;
  }
  const contentEl = document.getElementById('storyContent');
  const text = (typeof currentSections !== 'undefined' && currentSections[currentSectionIndex])
    ? currentSections[currentSectionIndex]
    : (contentEl ? contentEl.innerText : '');

  if (!text || text.includes('ஏற்றப்படுகிறது')) {
    alert('வாசிப்பதற்கு முதலில் ஒரு படைப்பைத் தேர்ந்தெடுக்கவும்.');
    return;
  }
  startChunkedSpeech(text, null, false);
}

function toggleCardSpeak(text, btnEl) {
  if (!('speechSynthesis' in window)) return;
  if (isSpeaking && activeCardSpeakBtn === btnEl) {
    stopSpeaking();
    return;
  }
  stopSpeaking();
  const cleanText = String(text || '').replace(/[*#_`]/g, '');
  startChunkedSpeech(cleanText, btnEl, false);
}

function startChunkedSpeech(text, cardBtn = null, autoResumeHandsFree = false) {
  unlockMobileSpeechEngine();
  window.speechSynthesis.cancel();

  const rawSentences = String(text).split(/(?<=[.!?।\n])\s+/);
  speechChunks = [];
  let buffer = '';
  for (const s of rawSentences) {
    if ((buffer + ' ' + s).length > 150) {
      if (buffer.trim()) speechChunks.push(buffer.trim());
      buffer = s;
    } else {
      buffer += (buffer ? ' ' : '') + s;
    }
  }
  if (buffer.trim()) speechChunks.push(buffer.trim());
  if (speechChunks.length === 0) return;

  currentChunkIndex = 0;
  isSpeaking = true;
  activeCardSpeakBtn = cardBtn;

  if (cardBtn) {
    cardBtn.textContent = '⏹️';
  } else {
    const mainBtn = document.getElementById('speakBtn');
    if (mainBtn) {
      mainBtn.textContent = '⏹️ வாசிப்பை நிறுத்து';
      mainBtn.classList.add('speaking');
    }
  }
  speakNextChunk(autoResumeHandsFree);
}

function speakNextChunk(autoResumeHandsFree = false) {
  if (!isSpeaking || currentChunkIndex >= speechChunks.length) {
    const shouldResume = autoResumeHandsFree || handsFreeVoiceMode;
    stopSpeaking();
    if (shouldResume && handsFreeVoiceMode) {
      setTimeout(() => startVoiceRecognition(true), 350);
    }
    return;
  }

  const cfg = getSelectedTamilVoiceConfig();
  const utterance = new SpeechSynthesisUtterance(speechChunks[currentChunkIndex]);
  utterance.lang = cfg.lang || 'ta-IN';
  if (cfg.voice) utterance.voice = cfg.voice;
  utterance.pitch = cfg.pitch;
  utterance.rate = cfg.rate;

  utterance.onend = () => {
    currentChunkIndex++;
    speakNextChunk(autoResumeHandsFree);
  };
  utterance.onerror = () => {
    currentChunkIndex++;
    if (currentChunkIndex < speechChunks.length) {
      speakNextChunk(autoResumeHandsFree);
    } else {
      stopSpeaking();
    }
  };

  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  isSpeaking = false;
  if (activeCardSpeakBtn) {
    activeCardSpeakBtn.textContent = '🔊';
    activeCardSpeakBtn = null;
  }
  const mainBtn = document.getElementById('speakBtn');
  if (mainBtn) {
    mainBtn.textContent = '🔊 ஒலியாகக் கேள்';
    mainBtn.classList.remove('speaking');
  }
}

function updateVoiceBanner(message, isError = false) {
  let statusBanner = document.getElementById('voiceAssistantStatus');
  if (!statusBanner) {
    // HTML-இல் இல்லாவிட்டாலும் தானாகவே அறிவிப்புப் பட்டையை உருவாக்குதல்
    const readerPanel = document.querySelector('.reader-panel') || document.body;
    statusBanner = document.createElement('div');
    statusBanner.id = 'voiceAssistantStatus';
    statusBanner.style.cssText = 'padding:10px 14px; margin:8px 0; border-radius:8px; border:1px solid #10b981; font-size:0.95rem; font-weight:600; display:flex; align-items:center;';
    readerPanel.prepend(statusBanner);
  }
  statusBanner.style.display = 'flex';
  statusBanner.style.background = isError ? '#fef2f2' : '#ecfdf5';
  statusBanner.style.borderColor = isError ? '#f87171' : '#10b981';
  statusBanner.style.color = isError ? '#991b1b' : '#064e3b';
  statusBanner.textContent = message;
}

function toggleAccessibleVoiceMode() {
  handsFreeVoiceMode = !handsFreeVoiceMode;
  const btn = document.getElementById('accessibleVoiceBtn');
  const statusBanner = document.getElementById('voiceAssistantStatus');

  if (btn) {
    btn.classList.toggle('active-voice-mode', handsFreeVoiceMode);
    btn.setAttribute('aria-pressed', String(handsFreeVoiceMode));
    btn.innerHTML = handsFreeVoiceMode
      ? '🟢 குரல் உரையாடல் இயக்கத்தில் (நிறுத்த அழுத்தவும்)'
      : '♿ குரல்வழி உரையாடல் (கேட்டுப் பதில் பெறு)';
  }

  if (handsFreeVoiceMode) {
    if (typeof switchViewTab === 'function') switchViewTab('reader');
    updateVoiceBanner('🎙️ குரல்வழி உரையாடல் தொடங்கப்பட்டுள்ளது. இப்போது தமிழில் பேசுங்கள்...');
    // செல்பேசியில் உடனடியாக ஒலிவாங்கியைத் தொடங்குவது பாதுகாப்பானது
    startVoiceRecognition(true);
  } else {
    stopVoiceRecognition();
    stopSpeaking();
    if (statusBanner) statusBanner.style.display = 'none';
    speakSystemFeedback('குரல்வழி உரையாடல் நிறுத்தப்பட்டது.', false);
  }
}

function toggleVoiceInput() {
  if (isListening) {
    stopVoiceRecognition();
  } else {
    startVoiceRecognition(false);
  }
}

// செல்பேசி மற்றும் கணினி இரண்டிலும் உடனடியாக இயங்கும் நேரடி SpeechRecognition (getUserMedia தடையின்றி)
function startVoiceRecognition(autoSubmitAfterSpeech = false) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    const msg = 'இந்த உலாவியில் குரல் உணரி (Speech Recognition) ஆதரவு இல்லை. Android-இல் Google Chrome உலாவியைப் பயன்படுத்தவும்.';
    updateVoiceBanner('⚠️ ' + msg, true);
    alert(msg);
    return;
  }

  if (isSpeaking) stopSpeaking();

  if (recognition) {
    try { recognition.abort(); } catch (e) {}
  }

  recognition = new SpeechRecognition();
  recognition.lang = 'ta-IN';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finalTranscript = '';

  recognition.onstart = () => {
    isListening = true;
    const micBtn = document.getElementById('micBtn');
    if (micBtn) {
      micBtn.classList.add('listening');
      micBtn.style.background = '#fee2e2';
      micBtn.style.borderColor = '#ef4444';
    }
    const queryBox = document.getElementById('userQuery');
    if (queryBox) queryBox.placeholder = '🎙️ கேட்கப்படுகிறது... தமிழில் பேசுங்கள்...';
    updateVoiceBanner('🎙️ ஒலிவாங்கி கேட்கிறது... இப்போது தமிழில் பேசுங்கள்.');
  };

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += transcript + ' ';
      } else {
        interim += transcript;
      }
    }
    const queryBox = document.getElementById('userQuery');
    if (queryBox) queryBox.value = (finalTranscript || interim).trim();
  };

  recognition.onerror = (e) => {
    isListening = false;
    const micBtn = document.getElementById('micBtn');
    if (micBtn) {
      micBtn.classList.remove('listening');
      micBtn.style.background = '';
      micBtn.style.borderColor = '';
    }

    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      const errMsg = 'ஒலிவாங்கி (Microphone) அனுமதி மறுக்கப்பட்டுள்ளது. உலாவி அமைப்புகளில் Microphone -> Allow என மாற்றவும்.';
      updateVoiceBanner('⚠️ ' + errMsg, true);
      return;
    }

    if (e.error === 'audio-capture') {
      const errMsg = 'ஒலிவாங்கி வேறொரு செயலியால் (அழைப்பு / Meet) பயன்படுத்தப்படுகிறது.';
      updateVoiceBanner('⚠️ ' + errMsg, true);
      return;
    }

    if (handsFreeVoiceMode && e.error === 'no-speech') {
      updateVoiceBanner('🎙️ குரல் கேட்கவில்லை... மீண்டும் செவிமடுக்கிறது...');
      setTimeout(() => {
        if (handsFreeVoiceMode && !isSpeaking) startVoiceRecognition(true);
      }, 500);
      return;
    }

    updateVoiceBanner('⚠️ குரல் பதிவுப் பிழை: ' + e.error, true);
  };

  recognition.onend = () => {
    isListening = false;
    const micBtn = document.getElementById('micBtn');
    if (micBtn) {
      micBtn.classList.remove('listening');
      micBtn.style.background = '';
      micBtn.style.borderColor = '';
    }
    const queryBox = document.getElementById('userQuery');
    if (queryBox) queryBox.placeholder = 'பாடல் வரி, சொல், தலைப்பு அல்லது வினாவை உள்ளிடுக...';

    const spokenText = (queryBox ? queryBox.value : '').trim();
    if (spokenText) {
      updateVoiceBanner('✅ பதிவு செய்யப்பட்டது: ' + spokenText, false);
      if (autoSubmitAfterSpeech || handsFreeVoiceMode) {
        handleVoiceCommandOrQuestion(spokenText);
      }
    } else if (!handsFreeVoiceMode) {
      updateVoiceBanner('ℹ️ குரல் எதுவும் பதிவாகவில்லை. மீண்டும் 🎤 பொத்தானை அழுத்திப் பேசவும்.', true);
    }
  };

  try {
    recognition.start();
  } catch (err) {
    updateVoiceBanner('⚠️ ஒலிவாங்கித் தொடக்கப் பிழை: ' + err.message, true);
  }
}

function stopVoiceRecognition() {
  if (recognition) {
    try { recognition.abort(); } catch (e) {}
  }
  isListening = false;
  const micBtn = document.getElementById('micBtn');
  if (micBtn) {
    micBtn.classList.remove('listening');
    micBtn.style.background = '';
    micBtn.style.borderColor = '';
  }
}

async function handleVoiceCommandOrQuestion(spokenText) {
  const q = spokenText.trim();

  if (/^(நிறுத்து|போதும்|மூடு|stop)$/i.test(q)) {
    const queryBox = document.getElementById('userQuery');
    if (queryBox) queryBox.value = '';
    if (handsFreeVoiceMode) toggleAccessibleVoiceMode();
    else stopSpeaking();
    return;
  }

  if (q.includes('அடுத்த படைப்பு') || q.includes('அடுத்த கதை') || q.includes('அடுத்த பாடல்')) {
    const queryBox = document.getElementById('userQuery');
    if (queryBox) queryBox.value = '';
    const idx = catalog.findIndex(c => c.id === currentStoryId);
    if (idx >= 0 && idx + 1 < catalog.length) {
      await selectStory(catalog[idx + 1], false);
      const nextTitle = catalog[idx + 1].title;
      speakSystemFeedback(`அடுத்த படைப்பு: ${nextTitle}. வாசிக்க வேண்டுமா அல்லது கேள்வி கேட்கிறீர்களா?`, true);
    } else {
      speakSystemFeedback('இதுவே இறுதிப் படைப்பு. வேறு கேள்வி கேளுங்கள்.', true);
    }
    return;
  }

  if (q.includes('கதையை வாசி') || q.includes('பாடலை வாசி') || q.includes('முழுவதும் வாசி') || q === 'வாசி') {
    const queryBox = document.getElementById('userQuery');
    if (queryBox) queryBox.value = '';
    const text = (typeof currentSections !== 'undefined' && currentSections[currentSectionIndex]) ? currentSections[currentSectionIndex] : '';
    if (text) {
      startChunkedSpeech(text, null, true);
    }
    return;
  }

  if (typeof sendMessage === 'function') {
    await sendMessage(true);
  }
}

// மாற்றுச் செயலிப் பெயர்கள் (Index.html-இல் வேறு பெயர்கள் இருந்தாலும் இயங்குவதற்காக)
window.speakStory = toggleSpeak;
window.readAloud = toggleSpeak;
window.startVoiceAssistant = toggleAccessibleVoiceMode;
window.startVoiceTyping = toggleVoiceInput;
