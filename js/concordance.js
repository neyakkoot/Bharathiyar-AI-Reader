// ==========================================
// 7. பாரதியார் படைப்புகள் கூட்டுத்தொடரடைவு (concordance.js)
// ==========================================
let concordanceIndexMap = null; // Map: initialSyllable -> Map(word -> { count, entries: [...] })
let currentConcLetter = 'அ';
let currentConcWords = [];

const CONC_VOWELS = ['', 'ா', 'ி', 'ீ', 'ு', 'ூ', 'ெ', 'ே', 'ை', 'ொ', 'ோ', 'ௌ'];
const CONC_CONSONANTS = ['க', 'ச', 'ஞ', 'த', 'ந', 'ப', 'ம', 'ய', 'ர', 'ல', 'வ'];
const CONC_PURE_VOWELS = ['அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ'];

function getTamilFirstSyllable(word) {
  if (!word) return '';
  const first = word[0];
  if (CONC_PURE_VOWELS.includes(first)) return first;
  const second = word[1] || '';
  if (CONC_VOWELS.includes(second)) return first + second;
  return first;
}

function buildFullConcordanceIndex() {
  if (concordanceIndexMap) return concordanceIndexMap;
  concordanceIndexMap = new Map();

  for (const item of catalog) {
    const doc = corpusCache.get(item.id);
    if (!doc || !doc.content) continue;

    const lines = doc.content.split(/\n+/).map(l => l.trim()).filter(Boolean);
    lines.forEach((line, lineIdx) => {
      const words = extractTamilWords(line);
      const uniqueInLine = new Set(words);
      // நிகழ்வெண் ஒவ்வொரு சொல்லுக்கும் கணக்கிடப்படும்
      for (const w of words) {
        const cleanW = w.replace(/^[.,;:!?"'“”‘’()[\]\-–—]+|[.,;:!?"'“”‘’()[\]\-–—]+$/g, '');
        if (!cleanW) continue;
        const syl = getTamilFirstSyllable(cleanW);
        if (!syl) continue;

        if (!concordanceIndexMap.has(syl)) {
          concordanceIndexMap.set(syl, new Map());
        }
        const wordMap = concordanceIndexMap.get(syl);
        if (!wordMap.has(cleanW)) {
          wordMap.set(cleanW, { word: cleanW, count: 0, entries: [] });
        }
        const record = wordMap.get(cleanW);
        record.count += 1;
        record.entries.push({
          storyId: item.id,
          storyTitle: item.title,
          genre: item.genre || 'படைப்பு',
          lineNo: lineIdx + 1,
          lineText: line
        });
      }
    });
  }
  return concordanceIndexMap;
}

function renderConcordanceAlphaGrid() {
  const grid = document.getElementById('concAlphaGrid');
  if (!grid) return;
  const idxMap = buildFullConcordanceIndex();
  grid.innerHTML = '';

  const rows = [CONC_PURE_VOWELS];
  CONC_CONSONANTS.forEach(c => {
    rows.push(CONC_VOWELS.map(v => c + v));
  });

  rows.forEach(row => {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'conc-alpha-row';
    row.forEach(syl => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'conc-alpha-cell' + (syl === currentConcLetter ? ' active' : '');
      const hasWords = idxMap.has(syl) && idxMap.get(syl).size > 0;
      if (!hasWords) btn.classList.add('empty');
      btn.textContent = syl;
      btn.onclick = () => selectConcLetter(syl);
      rowDiv.appendChild(btn);
    });
    grid.appendChild(rowDiv);
  });
}

function selectConcLetter(syl) {
  currentConcLetter = syl;
  const idxMap = buildFullConcordanceIndex();
  renderConcordanceAlphaGrid();

  const wordMap = idxMap.get(syl) || new Map();
  currentConcWords = Array.from(wordMap.values()).sort((a, b) => a.word.localeCompare(b.word, 'ta'));

  const filterInput = document.getElementById('concWordFilter');
  if (filterInput) filterInput.value = '';

  const meta = document.getElementById('concSelectedMeta');
  if (meta) {
    const totalOcc = currentConcWords.reduce((s, x) => s + x.count, 0);
    meta.textContent = `எழுத்து: "${syl}" | தனிச்சொற்கள்: ${currentConcWords.length} | மொத்த நிகழ்வெண்: ${totalOcc}`;
  }

  renderConcWordList(currentConcWords);

  if (currentConcWords.length > 0) {
    showConcordanceForWord(currentConcWords[0]);
  } else {
    const body = document.getElementById('concLinesBody');
    if (body) body.innerHTML = `<p style="color:var(--muted); padding:14px;">"${syl}" எழுத்தில் தொடங்கும் சொற்கள் இல்லை.</p>`;
  }
}

function filterConcWordList() {
  const q = (document.getElementById('concWordFilter')?.value || '').trim();
  if (!q) {
    renderConcWordList(currentConcWords);
    return;
  }
  const filtered = currentConcWords.filter(item => item.word.includes(q));
  renderConcWordList(filtered);
}

function renderConcWordList(list) {
  const listEl = document.getElementById('concWordList');
  if (!listEl) return;
  listEl.innerHTML = '';

  list.forEach((item, idx) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'conc-word-item' + (idx === 0 ? ' active' : '');
    row.innerHTML = `<span class="cw-text">${escapeHtml(item.word)}</span> <span class="cw-count">${item.count}</span>`;
    row.onclick = () => {
      document.querySelectorAll('.conc-word-item').forEach(el => el.classList.remove('active'));
      row.classList.add('active');
      showConcordanceForWord(item);
    };
    listEl.appendChild(row);
  });
}

function showConcordanceForWord(record) {
  const body = document.getElementById('concLinesBody');
  if (!body) return;

  const escapedWord = record.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const highlightRe = new RegExp(`(${escapedWord})`, 'g');

  const linesHtml = record.entries.map(e => {
    const safeLine = escapeHtml(e.lineText).replace(highlightRe, '<mark class="conc-hl">$1</mark>');
    return `<div class="conc-entry-line">
      <span class="conc-line-text">${safeLine}</span> –
      <a href="javascript:void(0)" class="conc-ref-link" onclick="openStoryFromConcordance('${e.storyId}')" title="முழுப் படைப்பையும் காண சொடுக்கவும்">
        பாரதி_${escapeHtml(e.genre)}. ${escapeHtml(e.storyTitle)}:${e.lineNo}
      </a>
    </div>`;
  }).join('');

  body.innerHTML = `
    <div class="conc-word-banner">
      <strong>${escapeHtml(record.word)} (${record.count})</strong>
    </div>
    <div class="conc-entries-wrap">${linesHtml}</div>
    <div class="conc-top-jump">
      <a href="javascript:void(0)" onclick="scrollConcordanceTop()">⬆️ மேல்</a>
    </div>
  `;
}

function scrollConcordanceTop() {
  const view = document.getElementById('concordanceView');
  if (view) view.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function openStoryFromConcordance(storyId) {
  const item = catalog.find(c => c.id === storyId);
  if (!item) return;
  switchViewTab('reader');
  await selectStory(item, true);
}

window.selectConcLetter = selectConcLetter;
window.filterConcWordList = filterConcWordList;
window.scrollConcordanceTop = scrollConcordanceTop;
window.openStoryFromConcordance = openStoryFromConcordance;
