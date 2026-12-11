// ==========================================
// 5. செமினி & Groq ஏஐ இணைப்புப் பொறி (ai-engine.js)
// ==========================================
async function streamGeminiFast(apiKey, promptText, maxTokens, targetElement) {
  const chatBox = document.getElementById('chatBox');

  let models = [];
  try {
    models = JSON.parse(sessionStorage.getItem('bharathi_valid_models') || '[]');
  } catch (e) {}

  if (models.length === 0) {
    const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const listData = await listRes.json();
    if (listData.error) {
      throw new Error(`API Key பிழை: ${listData.error.message}`);
    }
    models = (listData.models || [])
      .filter(m =>
        m.supportedGenerationMethods &&
        m.supportedGenerationMethods.includes('generateContent') &&
        !/vision|image|embedding|tts/i.test(m.name)
      )
      .map(m => m.name)
      .sort((a, b) => {
        const score = (n) => n.includes('flash-lite') ? 1 : n.includes('flash') ? 2 : 5;
        return score(a) - score(b);
      })
      .slice(0, 4);

    if (models.length > 0) {
      sessionStorage.setItem('bharathi_valid_models', JSON.stringify(models));
    } else {
      throw new Error('உங்கள் API Key-க்குப் பொருத்தமான Gemini மாதிரிகள் கிடைக்கவில்லை.');
    }
  }

  let lastErrorMsg = '';

  for (const modelName of models) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/${modelName}:streamGenerateContent?alt=sse&key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: {
            maxOutputTokens: maxTokens,
            temperature: 0.4
          }
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        lastErrorMsg = errBody?.error?.message || `HTTP ${res.status}`;
        if (res.status === 404) sessionStorage.removeItem('bharathi_valid_models');
        continue;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let fullAnswer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.slice(6).trim();
            if (!jsonStr || jsonStr === '[DONE]') continue;
            const chunk = JSON.parse(jsonStr);
            if (chunk.error) {
              lastErrorMsg = chunk.error.message;
              throw new Error(lastErrorMsg);
            }
            const partText = chunk?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (partText) {
              fullAnswer += partText;
              targetElement.textContent = fullAnswer;
              chatBox.scrollTop = chatBox.scrollHeight;
            }
          }
        }
      }
      if (fullAnswer.trim()) return fullAnswer;
    } catch (e) {
      clearTimeout(timeoutId);
      if (!lastErrorMsg) lastErrorMsg = e.name === 'AbortError' ? 'சேவையக நேரம் முடிந்தது' : e.message;
    }
  }

  throw new Error(lastErrorMsg || 'தற்போது சேவையகத்தில் அதிகப் பளு உள்ளது. சற்று நேரம் கழித்து முயலவும்.');
}

async function streamGroqFast(apiKey, systemPrompt, query, maxTokens, targetElement) {
  const chatBox = document.getElementById('chatBox');
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      stream: true,
      max_tokens: maxTokens,
      temperature: 0.4,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: query }
      ]
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullAnswer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const jsonStr = line.slice(6).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;
        try {
          const chunk = JSON.parse(jsonStr);
          const delta = chunk?.choices?.[0]?.delta?.content || '';
          if (delta) {
            fullAnswer += delta;
            targetElement.textContent = fullAnswer;
            chatBox.scrollTop = chatBox.scrollHeight;
          }
        } catch (e) {}
      }
    }
  }
  return fullAnswer;
}

async function sendMessage() {
  const input = document.getElementById('userQuery');
  const query = input.value.trim();
  if (!query) return;

  toggleAiExpand(true);
  appendUserMessage(`[${selectedGenre}] ${query}`);
  input.value = '';

  const apiKey = sessionStorage.getItem('bharathi_ai_key');
  const provider = sessionStorage.getItem('bharathi_ai_provider') || 'gemini-auto';

  const matchedDocs = retrieveRelevantPassages(query);
  const sourceNames = matchedDocs.map(d => d.title).join(', ');
  const currentTitle = activeMeta ? activeMeta.title : 'பாரதியார் படைப்பு';
  const currentFullText = sections.length > 0 ? sections[currentSectionIdx].text : '';

  // API Key இல்லாதபோது உள்ளூர் தமிழ் ஆய்வுப் பொறி மூலம் உடனடி விடை
  if (!apiKey) {
    const localAnswer = generateZeroKeyLocalResponse(query, currentTitle, currentFullText, matchedDocs, selectedGenre);
    appendGeminiStudyCard(
      localAnswer,
      `🛡️ உள்ளூர் மூலத் தரவு ஆய்வு (API Key இன்றி இயங்குகிறது): ${sourceNames || currentTitle}`,
      '⚡ உள்ளூர் தமிழ் ஆய்வு'
    );
    return;
  }

  // API Key உள்ளபோது செமினி / Groq வழியாக விரிவான ஏஐ ஆய்வு
  const contextBlock = matchedDocs
    .map(d => `=== படைப்பு: ${d.title} (${d.book}) ===\n${d.content.slice(0, 900)}`)
    .join('\n\n');

  const currentShortText = currentFullText.slice(0, 1400);
  const isCreative = /(மாதிரியாக|புதிய படைப்பு|புதிய கவிதை|புதிய சிறுகதை|எழுது|இதே சந்தத்தில்|இதே நடையில்)/i.test(query) &&
                     !/(பொருள்|ஆராய்க|விளக்குக|கூறுக|சுருக்கம்|உவமை|உருவகம்|சொற்பொருள்)/i.test(query);
  const maxTokens = 1600;

  const bodyEl = appendGeminiStudyCard(
    isCreative
      ? '⚡ பாரதியார் நடையில் புதிய படைப்பை உருவாக்குகிறது...'
      : '⚡ மூலத் தரவுகளைச் சரிபார்த்து விடையளிக்கிறது...',
    `🛡️ ஆதாரத் தரவுகள்: ${sourceNames || currentTitle}`,
    '✨ செமினி ஆய்வு'
  );

  const tamilGrammarRules = `
தமிழ் இலக்கண மற்றும் எழுத்துத் தூய்மை விதிகள் (100% கட்டாயம்):
1. தொல்காப்பிய நூன்மரபு மற்றும் மொழிமரபு விதிப்படி, புள்ளி வைத்த மெய்யெழுத்தோ ('்') உயிர்மெய்க் குறியீடுகளோ எந்தவொரு சொல்லின் அல்லது வரியின் முதலிலும் ஒருபோதும் வராது; முதல் சொல் முழுமையான உயிர் அல்லது உயிர்மெய் எழுத்தில் மட்டுமே தொடங்க வேண்டும்.
2. சந்திப் பிழைகள் (வல்லினம் மிகும் மற்றும் மிகா இடங்கள்), திணை-பால்-எண்-இட வழுக்கள் இல்லாமல் 100% இலக்கணச் சுத்தமான செந்தமிழில் எழுதவும்.
3. பிறமொழிச் சொற்களையும் கிரந்த எழுத்துகளையும் தவிர்த்துத் தூய தமிழ் நடையைப் பின்பற்றவும்.
4. வாக்கியங்களையோ பாடல் அடிகளையோ பாதியில் நிறுத்தாமல், முழுமையான முற்றுப்புள்ளியுடன் நிறைவு செய்யவும்.`;

  const systemPrompt = isCreative
    ? `நீங்கள் மகாகவி சுப்பிரமணிய பாரதியாரின் இலக்கிய மரபிலும் தமிழ் இலக்கணத்திலும் தேர்ந்த புலவர்.
கீழே திரையில் உள்ள "${currentTitle}" என்ற அசல் பாரதியார் படைப்பின் யாப்பு, சந்தம், அடிகளின் நீளம், எதுகை-மோனை மற்றும் ஓசை நயத்தை 100% துல்லியமாக மாதிரியாகக் கொண்டு புதிய ${selectedGenre} படைப்பினை முழுமையாக எழுதுக.
${tamilGrammarRules}

மாதிரி அசல் படைப்பு (${currentTitle}):
${currentShortText}`
    : `நீங்கள் ஜெமினி உதவியுடன் இயங்கும் 100% உண்மைத் தன்மை கொண்ட பாரதியார் இலக்கியப் பேராசிரியர்.
${tamilGrammarRules}

கண்டிப்பான ஆய்வு விதிகள் (Zero-Hallucination Rules):
1. கீழே வழங்கப்பட்டுள்ள அசல் JSON மூலத் தரவுகளில் உள்ள தகவல்களையும் வரிகளையும் மட்டுமே கொண்டு 100% பிழையற்ற விடையளிக்கவும்; தரவில் இல்லாத வரிகளைக் கற்பனையாக எழுதவே கூடாது.
2. பதிலின் தொடக்கத்தில்: "முந்தைய உரையாடலின் தொடர்ச்சியாக, '${currentTitle}' படைப்பிலிருந்து 100% உறுதியான, பிழையற்ற அசல் வரிகளையும் அதன் விரிவான ஆய்வுப் பார்வையையும் கீழே வழங்குகிறேன்." எனத் தொடங்கி, அசல் வரிகளை மேற்கோள் காட்டி "${selectedGenre}" நோக்கில் விளக்கவும்.

தற்போதைய அசல் படைப்பு (${currentTitle}):
${currentShortText}

தொடர்புடைய பிற ஆதாரத் தரவுகள்:
${contextBlock}`;

  try {
    if (provider !== 'groq') {
      await streamGeminiFast(apiKey, `${systemPrompt}\n\nபயனர் வினா: ${query}`, maxTokens, bodyEl);
    } else {
      await streamGroqFast(apiKey, systemPrompt, query, maxTokens, bodyEl);
    }

    if (bodyEl.textContent) {
      bodyEl.textContent = bodyEl.textContent
        .replace(/^[\s\u0BBE-\u0BCD\u0BD7]+/, '')
        .replace(/\n[\u0BBE-\u0BCD\u0BD7]+/g, '\n')
        .trim();
    }
  } catch (err) {
    bodyEl.textContent = 'பிழை ஏற்பட்டது: ' + err.message;
  }
}
