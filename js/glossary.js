// ==========================================
// 7. அருஞ்சொற்களஞ்சியம் (Sangampedia 10x12 எழுத்து அட்டவணை - glossary.js)
// ==========================================
const SYLLABLE_ROWS = [
  ['அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ'],
  ['க', 'கா', 'கி', 'கீ', 'கு', 'கூ', 'கெ', 'கே', 'கை', 'கொ', 'கோ', 'கௌ'],
  ['ச', 'சா', 'சி', 'சீ', 'சு', 'சூ', 'செ', 'சே', 'சை', 'சொ', 'சோ', 'சௌ'],
  ['ஞ', 'ஞா', 'ஞி', 'ஞீ', 'ஞு', 'ஞூ', 'ஞெ', 'ஞே', 'ஞை', 'ஞொ', 'ஞோ', 'ஞௌ'],
  ['த', 'தா', 'தி', 'தீ', 'து', 'தூ', 'தெ', 'தே', 'தை', 'தொ', 'தோ', 'தௌ'],
  ['ந', 'நா', 'நி', 'நீ', 'நு', 'நூ', 'நெ', 'நே', 'நை', 'நொ', 'நோ', 'நௌ'],
  ['ப', 'பா', 'பி', 'பீ', 'பு', 'பூ', 'பெ', 'பே', 'பை', 'பொ', 'போ', 'பௌ'],
  ['ம', 'மா', 'மி', 'மீ', 'மு', 'மூ', 'மெ', 'மே', 'மை', 'மொ', 'மோ', 'மௌ'],
  ['ய', 'யா', 'யி', 'யீ', 'யு', 'யூ', 'யெ', 'யே', 'யை', 'யொ', 'யோ', 'யௌ'],
  ['வ', 'வா', 'வி', 'வீ', 'வு', 'வூ', 'வெ', 'வே', 'வை', 'வொ', 'வோ', 'வௌ']
];

let glossaryIndexBySyllable = {};
let activeSyllable = null;

function getLeadingTamilSyllable(word) {
  if (!word) return '';
  const match = word.match(/^[\u0B85-\u0BB9][\u0BBE-\u0BCD\u0BD7]?/);
  return match ? match[0] : '';
}

function buildGlossaryFromCorpus() {
  const wordMap = new Map();

  for (const id in fullCorpusCache) {
    const doc = fullCorpusCache[id];
    if (!doc || !doc.content) continue;
    const lines = doc.content.split('\n');

    for (const line of lines) {
      const cleanLine = line.trim();
      if (!cleanLine) continue;
      // சொற்பிரிப்பு நெறி 1: நிறுத்தற்குறிகளை நீக்கித் தனித்தனிச் சொற்களாகப் பிரித்தல்
      const tokens = cleanLine
        .replace(/[?!.,:;"'()\[\]{}—–\-0-9]/g, ' ')
        .split(/\s+/)
        .map(t => t.trim())
        .filter(t => t.length >= 2 && /^[\u0B80-\u0BFF]+$/.test(t));

      for (const word of tokens) {
        if (!wordMap.has(word)) {
          wordMap.set(word, {
            word,
            count: 1,
            sampleLine: cleanLine.slice(0, 120),
            sourceTitle: doc.title
          });
        } else {
          wordMap.get(word).count++;
        }
      }
    }
  }

  glossaryIndexBySyllable = {};
  for (const row of SYLLABLE_ROWS) {
    for (const syl of row) {
      glossaryIndexBySyllable[syl] = [];
    }
  }

  for (const entry of wordMap.values()) {
    const syl = getLeadingTamilSyllable(entry.word);
    if (syl && glossaryIndexBySyllable[syl]) {
      glossaryIndexBySyllable[syl].push(entry);
    }
  }

  for (const syl in glossaryIndexBySyllable) {
    glossaryIndexBySyllable[syl].sort((a, b) => a.word.localeCompare(b.word, 'ta'));
  }

  const countEl = document.getElementById('glossaryCorpusCount');
  if (countEl) {
    countEl.textContent = `${Object.keys(fullCorpusCache).length} படைப்புகள் • ${wordMap.size.toLocaleString('ta-IN')} தனிச்சொற்கள்`;
  }

  renderSyllableMatrix();
  if (activeSyllable) {
    showGlossaryForSyllable(activeSyllable);
  }
}

function renderSyllableMatrix() {
  const table = document.getElementById('syllableMatrixTable');
  if (!table) return;
  table.innerHTML = '';

  SYLLABLE_ROWS.forEach(row => {
    const tr = document.createElement('tr');
    row.forEach(syl => {
      const td = document.createElement('td');
      const items = glossaryIndexBySyllable[syl] || [];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'syllable-btn' + (items.length > 0 ? ' has-words' : '') + (activeSyllable === syl ? ' active-syl' : '');
      btn.innerHTML = `<span>${syl}</span><span class="syl-count">${items.length}</span>`;
      btn.onclick = () => showGlossaryForSyllable(syl);
      td.appendChild(btn);
      tr.appendChild(td);
    });
    table.appendChild(tr);
  });
}

function showGlossaryForSyllable(syl) {
  activeSyllable = syl;
  renderSyllableMatrix();

  const items = glossaryIndexBySyllable[syl] || [];
  const titleEl = document.getElementById('selectedSyllableTitle');
  const countEl = document.getElementById('selectedSyllableCount');
  const gridEl = document.getElementById('glossaryWordsGrid');

  titleEl.textContent = `‘${syl}’ எழுத்தில் தொடங்கும் பாரதியார் சொற்கள்`;
  countEl.textContent = `${items.length} தனிச்சொற்கள்`;
  gridEl.innerHTML = '';

  if (items.length === 0) {
    gridEl.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem;">தற்போது ஏற்றப்பட்டுள்ள படைப்புகளில் ‘${syl}’ எழுத்தில் தொடங்கும் சொற்கள் இல்லை.</p>`;
    return;
  }

  items.slice(0, 150).forEach(entry => {
    const card = document.createElement('div');
    card.className = 'glossary-word-item';
    card.innerHTML = `
      <div class="gwi-top">
        <span class="gwi-word">${entry.word}</span>
        <span class="gwi-freq">${entry.count} முறை</span>
      </div>
      <div class="gwi-context">“${entry.sampleLine}...”</div>
      <div class="gwi-source">📖 ${entry.sourceTitle}</div>
    `;
    gridEl.appendChild(card);
  });
}

function resetGlossarySelection() {
  activeSyllable = null;
  renderSyllableMatrix();
  document.getElementById('selectedSyllableTitle').textContent = 'மேலேயுள்ள அட்டவணையில் ஏதேனும் ஒரு எழுத்தைச் சொடுக்கவும்';
  document.getElementById('selectedSyllableCount').textContent = '0 சொற்கள்';
  document.getElementById('glossaryWordsGrid').innerHTML =
    '<p style="color:var(--text-muted); font-size:0.9rem;">மேலேயுள்ள 10×12 தமிழ் எழுத்து அட்டவணையில் ஏதேனும் ஒரு எழுத்தைச் சொடுக்கிச் சொற்களையும் மூல வரிகளையும் காண்க.</p>';
}
