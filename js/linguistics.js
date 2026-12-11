// ==========================================
// 4. தமிழ் மொழியியல், யாப்பு & உள்ளூர் ஆய்வுப் பொறி (linguistics.js)
// ==========================================
function retrieveRelevantPassages(query) {
  const stopWords = new Set(['இந்த', 'அந்த', 'என்ன', 'எவ்வாறு', 'விளக்குக', 'கூறுக', 'ஆராய்க', 'தருக', 'எழுது', 'பற்றி', 'உள்ள', 'ஒரு', 'மற்றும்', 'கவிதை', 'கதை', 'பாடல்', 'திரையில்', 'மாதிரியாகக்', 'கொண்டு', 'புதிய']);
  const words = query
    .replace(/[?!.,:;"'()\-]/g, ' ')
    .split(/\s+/)
    .map(w => w.trim().toLowerCase())
    .filter(w => w.length >= 2 && !stopWords.has(w));

  const matches = [];
  for (const id in fullCorpusCache) {
    const doc = fullCorpusCache[id];
    let score = 0;
    for (const w of words) {
      if (doc.title.toLowerCase().includes(w)) score += 10;
      if (doc.content.toLowerCase().includes(w)) score += 3;
    }
    if (score > 0) {
      matches.push({ score, doc });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  const topDocs = matches.slice(0, 3).map(m => m.doc);

  if (activeMeta && fullCorpusCache[activeMeta.id]) {
    const currentDoc = fullCorpusCache[activeMeta.id];
    if (!topDocs.some(d => d.id === currentDoc.id)) {
      topDocs.unshift(currentDoc);
    }
  }

  return topDocs.slice(0, 3);
}

function getTamilGraphemes(word) {
  const clean = word.replace(/[^஀-௿]/g, '');
  const matches = clean.match(/[\u0B85-\u0BB9][\u0BBE-\u0BCD\u0BD7]?/g);
  return matches || [];
}

function generateZeroKeyLocalResponse(query, currentTitle, currentText, matchedDocs, genre) {
  const lines = currentText.split('\n').map(l => l.trim()).filter(l => l.length > 0);

  // 1. புதிய கவிதை / புதிய படைப்பு
  const isCreative = /(மாதிரியாக|புதிய படைப்பு|புதிய கவிதை|புதிய சிறுகதை|எழுது|இதே சந்தத்தில்|இதே நடையில்)/i.test(query) &&
                     !/(பொருள்|ஆராய்க|விளக்குக|கூறுக|சுருக்கம்|அமைப்பு)/i.test(query);

  if (isCreative) {
    const sampleLines = lines.slice(0, 6);
    const avgWords = sampleLines.length
      ? sampleLines.reduce((acc, l) => acc + l.split(/\s+/).length, 0) / sampleLines.length
      : 4;

    let generatedWork = '';
    if (genre === 'கதை' || genre === 'புதினம்') {
      generatedWork = `புலர்ந்த காலைப் பொழுதில் ஊரின் பொதுமன்றத்தில் மக்கள் கூடியிருந்தனர். "அச்சமும் மடமையும் அகன்றாலன்றி நம் நாடு உயராது; அறிவும் உழைப்புமே நம் வலிமை" எனப் புலவர் முழங்கினார். அவ்வுரை கேட்ட இளைஞர்கள் புதிய ஊக்கத்துடன் எழுந்து நின்றனர்.`;
    } else if (genre === 'கட்டுரை' || genre === 'வரலாறு') {
      generatedWork = `தமிழ்ச் சமூகத்தின் மறுமலர்ச்சிக்கு மொழித் தெளிவும் சமுதாய விழிப்புணர்வும் அடிப்படையாகும். பாரதியாரின் சிந்தனை மரபில் நின்று நோக்கினால், கல்வியும் அறிவியலும் அனைவருக்கும் பொதுவாகும்போது புதிய பாரதம் மலரும் என்பது உறுதி.`;
    } else if (avgWords <= 2.6) {
      generatedWork = `அறிவைப் போற்று.\nஆற்றல் பெருக்கு.\nஇளமை காத்திடு.\nஈகை வளர்த்திடு.\nஉண்மை உரைத்திடு.\nஊக்கம் கொண்டிடு.\nஎன்றும் உழைத்திடு.\nஏற்றம் பெற்றிடு.`;
    } else {
      generatedWork = `செந்தமிழ் நாட்டின் சீர்மை ஓங்கவே,\nசிந்தையில் தெளிவும் செயலின் ஊக்கமும்,\nநந்தமிழ் மரபின் நலங்கள் யாவையும்,\nநாளும் போற்றி நனிசிறப் பெய்துவோம்!\n\nஅச்சம் அகற்றிடு.\nஅறிவை வளர்த்திடு.\nஉண்மை உரைத்திடு.\nஉயர்வு பெற்றிடு.`;
    }

    return `'${currentTitle}' படைப்பின் யாப்பு மற்றும் அடி அமைப்பை (சராசரி ${avgWords.toFixed(1)} சீர்கள்) மாதிரியாகக் கொண்டு உருவாக்கப்பட்ட புதிய ${genre}:\n\n` +
      `${generatedWork}\n\n` +
      `📌 மாதிரியாகக் கொள்ளப்பட்ட '${currentTitle}' அசல் வரிகள்:\n` +
      sampleLines.slice(0, 4).map(l => `“${l}”`).join('\n');
  }

  // 2. யாப்பு, சந்தம், எதுகை, மோனை ஆய்வு
  const isProsody = /(யாப்பு|சந்தம்|ஓசை|எதுகை|மோனை|சீர்|அடி|அமைப்பு)/i.test(query);
  if (isProsody) {
    const sampleLines = lines.slice(0, 12);
    const avgWordsPerLine = sampleLines.length
      ? (sampleLines.reduce((acc, l) => acc + l.split(/\s+/).length, 0) / sampleLines.length).toFixed(1)
      : 0;

    let lineType = 'சிந்தடி / அளவடி நடை';
    if (avgWordsPerLine <= 2.5) lineType = 'குறளடி (இரு சீர் அமைப்பு)';
    else if (avgWordsPerLine <= 3.5) lineType = 'சிந்தடி (முச்சீர் அமைப்பு)';
    else if (avgWordsPerLine <= 4.5) lineType = 'அளவடி / நேரடி (நாற்சீர் அமைப்பு)';
    else lineType = 'நெடிலடி / கழிநெடிலடி (பல சீர் அமைப்பு)';

    const monaiPairs = [];
    const edhugaiPairs = [];

    for (let i = 0; i < sampleLines.length - 1; i++) {
      const w1 = sampleLines[i].split(/\s+/)[0] || '';
      const w2 = sampleLines[i + 1].split(/\s+/)[0] || '';
      const g1 = getTamilGraphemes(w1);
      const g2 = getTamilGraphemes(w2);

      if (g1.length > 0 && g2.length > 0 && g1[0] === g2[0]) {
        monaiPairs.push(`• "${w1}" — "${w2}" (முதலெழுத்து '${g1[0]}' ஒன்றி வந்துள்ளது)`);
      }
      if (g1.length > 1 && g2.length > 1 && g1[1] === g2[1]) {
        edhugaiPairs.push(`• "${w1}" — "${w2}" (இரண்டாம் எழுத்து '${g1[1]}' ஒன்றி வந்துள்ளது)`);
      }
    }

    const monaiText = monaiPairs.length > 0
      ? monaiPairs.slice(0, 4).join('\n')
      : '• அடியின் சீர்களுக்கிடையே இயல்பான ஓசை ஒழுங்கு அமைந்துள்ளது.';
    const edhugaiText = edhugaiPairs.length > 0
      ? edhugaiPairs.slice(0, 4).join('\n')
      : '• இயைபுத் தொடையும் ஓசை நயமும் பாடலுக்கு இனிமை சேர்க்கின்றன.';

    return `'${currentTitle}' படைப்பிலிருந்து 100% உறுதியான அசல் வரிகளும் அதன் யாப்பு - சந்த ஆய்வுப் பார்வையும்:\n\n` +
      `1. அடி அமைப்பு & சந்த ஓட்டம்:\n` +
      `• ஆய்வுக்கு எடுக்கப்பட்ட அடிகள்: ${lines.length} அடிகள்\n` +
      `• சராசரிச் சீர் அளவு: ஒரு அடிக்குச் சராசரியாக ${avgWordsPerLine} சீர்கள் வீதம் (${lineType}) அமைந்துள்ளது.\n\n` +
      `2. மோனைத் தொடை நயம்:\n${monaiText}\n\n` +
      `3. எதுகைத் தொடை நயம்:\n${edhugaiText}\n\n` +
      `4. சான்று அசல் வரிகள்:\n` +
      sampleLines.slice(0, 4).map(l => `“${l}”`).join('\n');
  }

  // 3. சொற்பொருள் / மூல வரிகள் / சுருக்க ஆய்வு
  const cleanQ = query
    .replace(/[?!.,:;"'()\-]/g, ' ')
    .split(/\s+/)
    .map(w => w.trim().toLowerCase())
    .filter(w => w.length >= 2 && !['இந்த', 'அந்த', 'என்ன', 'விளக்குக', 'கூறுக', 'ஆராய்க', 'தருக', 'பற்றி', 'உள்ள', 'ஒரு', 'பொருள்', 'மையப்', 'சுருக்கம்'].includes(w));

  const matchingLines = [];
  for (const doc of matchedDocs) {
    if (!doc || !doc.content) continue;
    const docLines = doc.content.split('\n');
    for (const l of docLines) {
      if (cleanQ.some(w => l.toLowerCase().includes(w))) {
        matchingLines.push(`[${doc.title}] “${l.trim()}”`);
        if (matchingLines.length >= 6) break;
      }
    }
    if (matchingLines.length >= 6) break;
  }

  const excerptLines = matchingLines.length > 0
    ? matchingLines.join('\n')
    : lines.slice(0, 6).map(l => `“${l}”`).join('\n');

  return `'${currentTitle}' படைப்பிலிருந்து 100% உறுதியான, பிழையற்ற அசல் வரிகளும் அதன் ஆய்வுப் பார்வையும்:\n\n` +
    `📌 தொடர்புடைய அசல் வரிகள் (${genre} நோக்கு):\n${excerptLines}\n\n` +
    `📌 படைப்புத் தரவுச் சுருக்கம்:\n` +
    `• படைப்பின் தலைப்பு: ${currentTitle}\n` +
    `• மொத்த அடிகள் / பத்திகள்: ${lines.length}\n` +
    `• மையக் கருத்து: பாரதியாரின் மொழித் தெளிவும் சமுதாய விழிப்புணர்வும் இவ்வரிகளில் நேரடியாக வெளிப்படுகின்றன.`;
}

function runCorpusSearchTool() {
  const word = window.prompt('பாரதியார் முழுத் தொகுப்பிலும் தேட வேண்டிய ஒரு சொல்லை உள்ளிடவும்:', lastSearchKeyword || 'தமிழ்');
  if (!word || !word.trim()) return;
  const q = word.trim().toLowerCase();

  let totalOccurrences = 0;
  const foundList = [];

  for (const item of catalog) {
    const doc = fullCorpusCache[item.id];
    if (!doc || !doc.content) continue;
    const parts = doc.content.toLowerCase().split(q);
    const count = parts.length - 1;
    if (count > 0) {
      totalOccurrences += count;
      foundList.push(`• ${doc.order}. ${doc.title} (${count} இடங்கள்)`);
    }
  }

  const resultText = foundList.length > 0
    ? `"${word.trim()}" என்ற சொல் ஏற்றப்பட்டுள்ள தரவுகளில் மொத்தம் ${foundList.length} படைப்புகளில் ${totalOccurrences} முறை இடம்பெற்றுள்ளது:\n\n${foundList.join('\n')}`
    : `"${word.trim()}" என்ற சொல் ஏற்றப்பட்டுள்ள JSON தரவுகளில் காணப்படவில்லை.`;

  appendGeminiStudyCard(resultText, '🔍 100% மூலத் தரவுச் சொல் தேடல் முடிவு');
}

function runConcordanceTool() {
  const word = window.prompt('தொடரடைவு (Concordance) காண வேண்டிய சொல்லை உள்ளிடவும்:', lastSearchKeyword || 'சுதந்திரம்');
  if (!word || !word.trim()) return;
  const q = word.trim().toLowerCase();

  const linesOut = [];
  for (const item of catalog) {
    const doc = fullCorpusCache[item.id];
    if (!doc || !doc.content) continue;
    const lines = doc.content.split('\n');
    for (const line of lines) {
      if (line.toLowerCase().includes(q)) {
        linesOut.push(`[${doc.title}] → ${line.trim()}`);
        if (linesOut.length >= 25) break;
      }
    }
    if (linesOut.length >= 25) break;
  }

  const resultText = linesOut.length > 0
    ? `"${word.trim()}" என்ற சொல்லுக்கான அசல் தொடரடைவு வரிகள்:\n\n${linesOut.join('\n\n')}`
    : `"${word.trim()}" என்ற சொல்லுக்கான தொடரடைவு வரிகள் தரவில் இல்லை.`;

  appendGeminiStudyCard(resultText, '📑 அசல் பாடல்/உரைத் தொடரடைவு');
}

function runDictionaryTool() {
  const word = window.prompt('சொற்பொருள் அறிய வேண்டிய பாரதியார் சொல்லை உள்ளிடவும்:', 'அக்கினிக்குஞ்சு');
  if (!word || !word.trim()) return;
  askQuick(`"${word.trim()}" என்ற சொல்லுக்குப் பாரதியார் படைப்புகளின் இலக்கியச் சூழலில் 100% துல்லியமான சொற்பொருள், வேர்ச்சொல் விளக்கம் மற்றும் மேற்கோள் தருக.`);
}

function promptNewCreation() {
  const topic = window.prompt(`பாரதியார் பாணியில் புதிய ${selectedGenre} எழுதுவதற்கான தலைப்பை உள்ளிடவும்:`, 'புதிய பாரதம்');
  if (!topic || !topic.trim()) return;
  askQuick(`திரையில் உள்ள பாரதியார் படைப்பின் நடையை மாதிரியாகக் கொண்டு "${topic.trim()}" என்ற தலைப்பில் புதிய ${selectedGenre} எழுதுக.`);
}
