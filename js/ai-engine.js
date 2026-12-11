// ==========================================
// 5. ஏஐ ஆய்வு & இலவச உள்ளூர் ஆய்வுப் பொறி (ai-engine.js)
// ==========================================
const GEMINI_FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash'
];

async function sendMessage(speakResponseAutomatically = false) {
  const input = document.getElementById('userQuery');
  const query = input.value.trim();
  if (!query) return;
  input.value = '';
  appendUserMessage(query);

  const shouldSpeakOut = speakResponseAutomatically || (typeof handsFreeVoiceMode !== 'undefined' && handsFreeVoiceMode);

  const provider = sessionStorage.getItem('bharathi_ai_provider') || 'gemini-auto';
  const apiKey = sessionStorage.getItem('bharathi_ai_key');

  const contentEl = document.getElementById('storyContent');
  const activeText = (typeof currentSections !== 'undefined' && currentSections[currentSectionIndex])
    ? currentSections[currentSectionIndex]
    : (contentEl ? contentEl.innerText : '');
  const activeTitle = document.getElementById('storyTitle').textContent;

  const relatedDocs = typeof retrieveRelevantPassages === 'function'
    ? retrieveRelevantPassages(query)
    : [];

  let multiDocContext = '';
  relatedDocs.forEach((doc, idx) => {
    multiDocContext += `\n--- தொடர்புடைய படைப்பு ${idx + 1}: ${doc.title} ---\n${doc.content.slice(0, 3200)}\n`;
  });

  if (!apiKey) {
    const localReply = typeof generateZeroKeyLocalResponse === 'function'
      ? generateZeroKeyLocalResponse(query, activeTitle, activeText, relatedDocs, selectedGenre)
      : 'உள்ளூர் ஆய்வுப் பொறி தயாராக உள்ளது.';
    const bodyEl = appendGeminiStudyCard(
      localReply,
      `🛡️ API Key இல்லாமல் இயங்கும் 100% உள்ளூர் மூலத் தரவுப் பொறி (ஆதாரம்: "${activeTitle}")`,
      '✨ உள்ளூர் இலக்கிய & யாப்பு ஆய்வு'
    );
    if (shouldSpeakOut && bodyEl) {
      const cardBtn = bodyEl.parentElement.querySelector('.card-speak-btn');
      const cleanText = bodyEl.textContent.replace(/[*#_`]/g, '');
      startChunkedSpeech(cleanText, cardBtn, handsFreeVoiceMode);
    }
    return;
  }

  const systemPrompt = `நீங்கள் மகாகவி சுப்பிரமணிய பாரதியாரின் படைப்புகளை ஆராயும் தமிழ் இலக்கியப் பேராசிரியர்.
தற்போது பயனர் தேர்ந்தெடுத்துள்ள இலக்கிய வகை: "${selectedGenre}".
விதிகள்:
1. கீழே தரப்பட்டுள்ள மூலப் படைப்புகளின் (JSON) தரவுகளை மட்டுமே அடிப்படையாகக் கொண்டு தூய தமிழில் (கிரந்த எழுத்துகளைத் தவிர்த்து) விடையளிக்கவும்.
2. தரப்பட்டுள்ள பாடத்தில் இல்லாத செய்திகளைக் கற்பனையாகக் கூற வேண்டாம்.

தற்போது திரையில் உள்ள படைப்பு (${activeTitle}):
${activeText.slice(0, 6500)}

தொகுப்பில் கண்டறியப்பட்ட பிற தொடர்புடைய படைப்புகள்:
${multiDocContext}`;

  const bodyEl = appendGeminiStudyCard('⏳ மூலப் படைப்புகளை ஆய்வு செய்கிறது...', `🛡️ 100% ஏற்றப்பட்ட JSON மூலத் தரவுகளின் அடிப்படையில் (ஆதாரம்: "${activeTitle}")`, '✨ செமினி ஆய்வு');

  try {
    let reply = '';
    if (provider === 'groq') {
      reply = await callGroq(apiKey, systemPrompt, query);
    } else {
      reply = await callGeminiWithAutoFallback(apiKey, systemPrompt, query);
    }
    bodyEl.textContent = reply;
    if (shouldSpeakOut) {
      const cardBtn = bodyEl.parentElement.querySelector('.card-speak-btn');
      const cleanText = reply.replace(/[*#_`]/g, '');
      startChunkedSpeech(cleanText, cardBtn, handsFreeVoiceMode);
    }
  } catch (err) {
    const fallbackReply = typeof generateZeroKeyLocalResponse === 'function'
      ? generateZeroKeyLocalResponse(query, activeTitle, activeText, relatedDocs, selectedGenre)
      : err.message;
    bodyEl.textContent = `⚠️ வெளிப்புற API இணைப்பு வரம்பு காரணமாக உள்ளூர் ஆய்வுப் பொறி வழியே பதில் வழங்கப்படுகிறது:\n\n${fallbackReply}`;
    if (shouldSpeakOut) {
      const cardBtn = bodyEl.parentElement.querySelector('.card-speak-btn');
      const cleanText = bodyEl.textContent.replace(/[*#_`]/g, '');
      startChunkedSpeech(cleanText, cardBtn, handsFreeVoiceMode);
    }
  }
}

async function callGeminiWithAutoFallback(key, systemPrompt, userPrompt) {
  let lastError = '';
  for (const model of GEMINI_FALLBACK_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.25 }
      })
    });
    const data = await res.json();
    if (res.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
      return data.candidates[0].content.parts[0].text;
    }
    lastError = data.error?.message || `HTTP ${res.status}`;
    if (res.status === 400 || res.status === 403) break;
  }
  throw new Error(lastError);
}

async function callGroq(key, systemPrompt, userPrompt) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      temperature: 0.25,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);
  return data.choices?.[0]?.message?.content || 'பதில் கிடைக்கவில்லை.';
}
