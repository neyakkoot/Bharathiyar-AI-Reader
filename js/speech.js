// ==========================================
// 3. தமிழ் ஒலி வாசிப்பு (TTS), ஆண்/பெண் குரல் பிரிப்பு & பார்வைத்திறன் அற்றோருக்கான குரல்வழி உரையாடல் (speech.js)
// ==========================================
let isSpeaking = false;
let speechChunks = [];
let currentChunkIndex = 0;
let activeCardSpeakBtn = null;
let recognition = null;
let isListening = false;
let handsFreeVoiceMode = false;

function getTamilVoices() {
  const voices = window.speechSynthesis.getVoices();
  return voices.filter(v =>
    (v.lang && v.lang.toLowerCase().includes('ta')) ||
    (v.name && v.name.toLowerCase().includes('tamil'))
  );
}

function classifyTamilVoice(gender) {
  const taVoices = getTamilVoices();
  if (taVoices.length === 0) return { voice: null, pitch: gender === 'female' ? 1.28 : 0.82, rate: gender === 'female' ? 1.0 : 0.94 };

  const femaleKeywords = ['female', 'woman', 'girl', 'pallavi', 'shruti', 'lekha', 'heera', 'kalpana', 'vani', 'geetha', 'priya', 'ananya', 'neerja', 'swara', 'google தமிழ்', 'microsoft pallavi'];
  const maleKeywords = ['male', 'man', 'boy', 'valluvar', 'ravi', 'hemant', 'prabhat', 'karthik', 'surya', 'kumar', 'madhur', 'microsoft valluvar'];

  if (gender === 'female') {
    const exactFemale = taVoices.find(v => {
      const n = v.name.toLowerCase();
      return femaleKeywords.some(k => n.includes(k)) && !maleKeywords.some(m => n.includes(m));
    });
    if (exactFemale) return { voice: exactFemale, pitch: 1.06, rate: 0.98 };

    const nonMale = taVoices.find(v => !maleKeywords.some(m => v.name.toLowerCase().includes(m)));
    if (nonMale) return { voice: nonMale, pitch: 1.15, rate: 1.0 };

    return { voice: taVoices[0], pitch: 1.38, rate: 1.03 };
  } else {
    const exactMale = taVoices.find(v => {
      const n = v.name.toLowerCase();
      return maleKeywords.some(k => n.includes(k)) && !femaleKeywords.some(f => n.includes(f));
    });
    if (exactMale) return { voice: exactMale, pitch: 0.96, rate: 0.94 };

    const anyTa = taVoices[taVoices.length - 1] || taVoices[0];
    return { voice: anyTa, pitch: 0.72, rate: 0.92 };
  }
}

function getSelectedTamilVoiceConfig() {
  const genderEl = document.getElementById('voiceGender');
  const gender = genderEl ? genderEl.value : 'female';
  return classifyTamilVoice(gender);
}

function onVoiceGenderChange() {
  const gender = document.getElementById('voiceGender').value;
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
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const cfg = getSelectedTamilVoiceConfig();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = 'ta-IN';
  if (cfg.voice) utt.voice = cfg.voice;
  utt.pitch = cfg.pitch;
  utt.rate = cfg.rate;

  utt.onend = () => {
    if (onDoneCallback) onDoneCallback();
    if (autoListenAfter && handsFreeVoiceMode) {
      setTimeout(() => startVoiceRecognition(true), 350);
    }
  };
  utt.onerror = () => {
    if (onDoneCallback) onDoneCallback();
  };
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
  const text = currentSections[currentSectionIndex] || '';
  if (!text) return;
  startChunkedSpeech(text, null);
}

function toggleCardSpeak(text, btnEl) {
  if (!('speechSynthesis' in window)) return;
  if (isSpeaking && activeCardSpeakBtn === btnEl) {
    stopSpeaking();
    return;
  }
  stopSpeaking();
  const cleanText = text.replace(/[*#_`]/g, '');
  startChunkedSpeech(cleanText, btnEl);
}

function startChunkedSpeech(text, cardBtn = null, autoResumeHandsFree = false) {
  window.speechSynthesis.cancel();
  const rawSentences = text.split(/(?<=[.!?।\n])\s+/);
  speechChunks = [];
  let buffer = '';
  for (const s of rawSentences) {
    if ((buffer + ' ' + s).length > 180) {
      if (buffer.trim()) speechChunks.push(buffer.trim());
      buffer = s;
    } else {
      buffer += (buffer ? ' ' : '') + s;
    }
  }
  if (buffer.trim()) speechChunks.push(buffer.trim());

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
      setTimeout(() => {
        startVoiceRecognition(true);
      }, 450);
    }
    return;
  }
  const cfg = getSelectedTamilVoiceConfig();
  const utterance = new SpeechSynthesisUtterance(speechChunks[currentChunkIndex]);
  utterance.lang = 'ta-IN';
  if (cfg.voice) utterance.voice = cfg.voice;
  utterance.pitch = cfg.pitch;
  utterance.rate = cfg.rate;

  utterance.onend = () => {
    currentChunkIndex++;
    speakNextChunk(autoResumeHandsFree);
  };
  utterance.onerror = () => stopSpeaking();
  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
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
  const statusBanner = document.getElementById('voiceAssistantStatus');
  if (!statusBanner) return;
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
    switchViewTab('reader');
    updateVoiceBanner('🎙️ குரல்வழி உரையாடல் தொடங்கப்பட்டுள்ளது. அறிவிப்பு முடிந்ததும் பேசுங்கள்...');
    const currentTitle = document.getElementById('storyTitle')?.textContent || 'பாரதியார் படைப்பு';
    speakSystemFeedback(
      `வணக்கம். குரல்வழி உரையாடல் தொடங்கப்பட்டுள்ளது. இப்போது திரையில் உள்ள படைப்பு: ${currentTitle}. உங்கள் கேள்வியைச் சொல்லுங்கள்.`,
      true
    );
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

async function ensureMicrophoneAccess() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop());
    return true;
  } catch (err) {
    let reason = 'ஒலிவாங்கி (Microphone) அனுமதி மறுக்கப்பட்டுள்ளது அல்லது Google Meet போன்ற வேறொரு செயலி ஒலிவாங்கியைப் பயன்படுத்துகிறது.';
    if (err.name === 'NotFoundError') {
      reason = 'கணினியில் ஒலிவாங்கி (Microphone) இணைக்கப்படவில்லை.';
    } else if (err.name === 'NotReadableError' || err.name === 'AbortError') {
      reason = 'Google Meet அல்லது வேறொரு செயலி ஒலிவாங்கியைப் பயன்படுத்துவதால் இங்கு இயக்க முடியவில்லை.';
    }
    updateVoiceBanner('⚠️ ' + reason, true);
    speakSystemFeedback(reason, false);
    return false;
  }
}

async function startVoiceRecognition(autoSubmitAfterSpeech = false) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    const msg = 'உங்கள் உலாவியில் குரல் தட்டச்சு (Speech Recognition) வசதி இல்லை. Google Chrome அல்லது Microsoft Edge பயன்படுத்தவும்.';
    updateVoiceBanner('⚠️ ' + msg, true);
    alert(msg);
    return;
  }

  if (isSpeaking) stopSpeaking();

  const micReady = await ensureMicrophoneAccess();
  if (!micReady) return;

  // ஒவ்வொரு முறையும் புதிய SpeechRecognition நிகழ்வை உருவாக்குவது Chrome முடக்கத்தைத் தவிர்க்கும்
  if (recognition) {
    try { recognition.abort(); } catch (e) {}
  }
  recognition = new SpeechRecognition();
  recognition.lang = 'ta-IN';
  recognition.interimResults = true;
  recognition.continuous = false;

  let finalTranscript = '';

  recognition.onstart = () => {
    isListening = true;
    const micBtn = document.getElementById('micBtn');
    if (micBtn) {
      micBtn.classList.add('listening');
      micBtn.title = 'பேசுங்கள்... கேட்கப்படுகிறது';
    }
    const queryBox = document.getElementById('userQuery');
    if (queryBox) queryBox.placeholder = '🎙️ கேட்கப்படுகிறது... தமிழில் பேசுங்கள்...';
    if (handsFreeVoiceMode) {
      updateVoiceBanner('🎙️ ஒலிவாங்கி கேட்கிறது... இப்போது உங்கள் வினாவைத் தமிழில் பேசுங்கள்.');
    }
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
    if (micBtn) micBtn.classList.remove('listening');

    if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') {
      const errMsg = 'ஒலிவாங்கி அணுக முடியவில்லை. உலாவியில் Microphone அனுமதியை வழங்கவும் அல்லது Google Meet அழைப்பை Mute செய்யவும்.';
      updateVoiceBanner('⚠️ ' + errMsg, true);
      speakSystemFeedback(errMsg, false);
      return;
    }

    if (handsFreeVoiceMode && e.error === 'no-speech') {
      updateVoiceBanner('🎙️ குரல் கேட்கவில்லை... மீண்டும் செவிமடுக்கிறது...');
      setTimeout(() => {
        if (handsFreeVoiceMode && !isSpeaking) startVoiceRecognition(true);
      }, 600);
    }
  };

  recognition.onend = () => {
    isListening = false;
    const micBtn = document.getElementById('micBtn');
    if (micBtn) {
      micBtn.classList.remove('listening');
      micBtn.title = 'குரல்வழிப் பேசித் தட்டச்சிடுக (Tamil Voice Typing)';
    }
    const queryBox = document.getElementById('userQuery');
    if (queryBox) queryBox.placeholder = 'பாடல் வரி, சொல், தலைப்பு அல்லது வினாவை உள்ளிடுக...';

    const spokenText = (queryBox ? queryBox.value : '').trim();
    if (spokenText && (autoSubmitAfterSpeech || handsFreeVoiceMode)) {
      handleVoiceCommandOrQuestion(spokenText);
    } else if (!spokenText && !handsFreeVoiceMode) {
      updateVoiceBanner('ℹ️ குரல் பதிவு செய்யப்படவில்லை. மீண்டும் ஒலிவாங்கி பொத்தானை அழுத்திப் பேசவும்.', true);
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
  if (micBtn) micBtn.classList.remove('listening');
}

async function handleVoiceCommandOrQuestion(spokenText) {
  const q = spokenText.trim();

  if (/^(நிறுத்து|போதும்|மூடு|stop)$/i.test(q)) {
    document.getElementById('userQuery').value = '';
    if (handsFreeVoiceMode) toggleAccessibleVoiceMode();
    else stopSpeaking();
    return;
  }

  if (q.includes('அடுத்த படைப்பு') || q.includes('அடுத்த கதை') || q.includes('அடுத்த பாடல்')) {
    document.getElementById('userQuery').value = '';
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
    document.getElementById('userQuery').value = '';
    const text = currentSections[currentSectionIndex] || '';
    if (text) {
      startChunkedSpeech(text, null, true);
    }
    return;
  }

  if (q.includes('பெண் குரல்') || q.includes('பெண்குரல்')) {
    document.getElementById('userQuery').value = '';
    const sel = document.getElementById('voiceGender');
    if (sel) sel.value = 'female';
    speakSystemFeedback('பெண் குரலுக்கு மாற்றப்பட்டுள்ளது. உங்கள் கேள்வியைக் கேளுங்கள்.', true);
    return;
  }
  if (q.includes('ஆண் குரல்') || q.includes('ஆண்குரல்')) {
    document.getElementById('userQuery').value = '';
    const sel = document.getElementById('voiceGender');
    if (sel) sel.value = 'male';
    speakSystemFeedback('ஆண் குரலுக்கு மாற்றப்பட்டுள்ளது. உங்கள் கேள்வியைக் கேளுங்கள்.', true);
    return;
  }

  await sendMessage(true);
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    getTamilVoices();
  };
}
