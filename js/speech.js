// ==========================================
// 3. ஒலி வாசிப்பு & குரல்வழித் தட்டச்சு (speech.js)
// ==========================================
function loadVoices() {
  availableVoices = window.speechSynthesis.getVoices();
}
loadVoices();
if (window.speechSynthesis.onvoiceschanged !== undefined) {
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function getSelectedTamilVoice(gender) {
  if (availableVoices.length === 0) loadVoices();
  const tamilVoices = availableVoices.filter(v =>
    v.lang.toLowerCase().includes('ta') || v.name.toLowerCase().includes('tamil')
  );
  if (tamilVoices.length === 0) return null;
  if (gender === 'male') {
    return tamilVoices.find(v => /valluvar|male|man|ravi|kumar/i.test(v.name)) || tamilVoices[tamilVoices.length - 1];
  }
  return tamilVoices.find(v => /pallavi|female|woman|kavitha|priya/i.test(v.name)) || tamilVoices[0];
}

function stopSpeaking() {
  isSpeaking = false;
  window.speechSynthesis.cancel();
  const btn = document.getElementById('speakBtn');
  if (btn) {
    btn.textContent = '🔊 ஒலியாகக் கேள்';
    btn.classList.remove('speaking');
  }
}

function toggleSpeak() {
  if (sections.length === 0) return;
  if (isSpeaking) { stopSpeaking(); return; }
  resetAllCardSpeakButtons();
  isSpeaking = true;
  const btn = document.getElementById('speakBtn');
  btn.textContent = '⏹ நிறுத்து';
  btn.classList.add('speaking');

  const gender = document.getElementById('voiceGender').value;
  const chosenVoice = getSelectedTamilVoice(gender);
  const utterance = new SpeechSynthesisUtterance(sections[currentSectionIdx].text);
  utterance.lang = 'ta-IN';
  if (chosenVoice) utterance.voice = chosenVoice;
  utterance.rate = 0.94;
  utterance.onend = () => stopSpeaking();
  utterance.onerror = () => stopSpeaking();
  window.speechSynthesis.speak(utterance);
}

function resetAllCardSpeakButtons() {
  document.querySelectorAll('.card-speak-btn').forEach(btn => {
    btn.textContent = '🔊';
    btn.style.background = '#f3f4f6';
    btn.style.color = '#374151';
  });
  activeCardSpeakBtn = null;
}

function toggleCardSpeak(text, btnElement) {
  if (!text) return;

  if (activeCardSpeakBtn === btnElement && window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    resetAllCardSpeakButtons();
    return;
  }

  stopSpeaking();
  resetAllCardSpeakButtons();

  const gender = document.getElementById('voiceGender').value;
  const chosenVoice = getSelectedTamilVoice(gender);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ta-IN';
  if (chosenVoice) utterance.voice = chosenVoice;
  utterance.rate = 0.94;

  activeCardSpeakBtn = btnElement;
  btnElement.textContent = '⏹';
  btnElement.style.background = '#fee2e2';
  btnElement.style.color = '#991b1b';

  utterance.onend = () => resetAllCardSpeakButtons();
  utterance.onerror = () => resetAllCardSpeakButtons();

  window.speechSynthesis.speak(utterance);
}

function toggleVoiceInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert('உங்கள் உலாவியில் குரல்வழித் தட்டச்சு (Speech Recognition) வசதி இல்லை. Google Chrome உலாவியைப் பயன்படுத்தவும்.');
    return;
  }

  const micBtn = document.getElementById('micBtn');
  if (isListening && recognition) {
    recognition.stop();
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = 'ta-IN';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isListening = true;
    micBtn.classList.add('listening');
    document.getElementById('userQuery').placeholder = '🎙️ பேசுங்கள்... உங்கள் குரல் எழுத்தாக மாறுகிறது...';
  };

  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    document.getElementById('userQuery').value = transcript;
  };

  recognition.onerror = () => {
    isListening = false;
    micBtn.classList.remove('listening');
    document.getElementById('userQuery').placeholder = 'பாடல் வரி, சொல், தலைப்பு அல்லது வினாவை உள்ளிடுக...';
  };

  recognition.onend = () => {
    isListening = false;
    micBtn.classList.remove('listening');
    document.getElementById('userQuery').placeholder = 'பாடல் வரி, சொல், தலைப்பு அல்லது வினாவை உள்ளிடுக...';
  };

  recognition.start();
}
