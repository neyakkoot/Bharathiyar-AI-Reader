// ==========================================
// 2. படைப்புப் பட்டியல், தேடல் & வாசிப்பான் (reader.js)
// ==========================================
const CORPUS_CACHE_STORAGE_KEY = 'bharathi_corpus_cache_v2';

function loadCachedCorpusFromStorage() {
  try {
    const raw = localStorage.getItem(CORPUS_CACHE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (parsed && Object.keys(parsed).length > 50) {
      fullCorpusCache = parsed;
      return true;
    }
  } catch (e) {}
  return false;
}

function saveCorpusToStorage() {
  try {
    localStorage.setItem(CORPUS_CACHE_STORAGE_KEY, JSON.stringify(fullCorpusCache));
  } catch (e) {
    // உலாவி சேமிப்பு அளவு (5MB) நிரம்பினால் நினைவகத்தில் மட்டும் வைத்துக்கொள்ளும்
  }
}

async function indexAllFilesInBackground() {
  const progressEl = document.getElementById('indexProgress');

  if (loadCachedCorpusFromStorage() && Object.keys(fullCorpusCache).length >= catalog.length) {
    isCorpusIndexed = true;
    if (progressEl) progressEl.textContent = `✅ ${catalog.length} படைப்புகளும் தயார் (விரைவுத் தேக்கம்)`;
    return;
  }

  let loaded = Object.keys(fullCorpusCache).length;
  const pendingItems = catalog.filter(item => !fullCorpusCache[item.id]);

  // ஒரே நேரத்தில் 15 கோப்புகளை இணைப்பாகப் (Parallel Batch) பதிவிறக்குதல்
  const BATCH_SIZE = 15;
  for (let i = 0; i < pendingItems.length; i += BATCH_SIZE) {
    const batch = pendingItems.slice(i, i + BATCH_SIZE);
    await Promise.all(batch.map(async (item) => {
      try {
        const res = await fetch(item.download_url);
        if (res.ok) {
          const data = await res.json();
          const sections = Array.isArray(data.sections) ? data.sections : [data.content || ''];
          const fullText = sections.join('\n\n');
          fullCorpusCache[item.id] = {
            title: data.title || item.title,
            content: fullText,
            sections: sections,
            url: data.url || ''
          };
        }
      } catch (e) {}
      loaded++;
    }));

    if (progressEl) {
      progressEl.textContent = `அட்டவணை: ${Math.min(loaded, catalog.length)} / ${catalog.length} படைப்புகள்`;
    }
  }

  isCorpusIndexed = true;
  saveCorpusToStorage();
  if (progressEl) {
    progressEl.textContent = `✅ ${catalog.length} படைப்புகளும் தேடலுக்குத் தயார்`;
  }
}

function renderStoryList(items, searchQuery = '') {
  const ul = document.getElementById('storyList');
  ul.innerHTML = '';
  items.forEach(item => {
    const li = document.createElement('li');
    li.className = 'story-item' + (item.id === currentStoryId ? ' active' : '');
    
    let snippetHtml = '';
    if (searchQuery && item._snippet) {
      snippetHtml = `<div class="story-snippet">"...${escapeHtml(item._snippet)}..."</div>`;
    }

    li.innerHTML = `
      <div class="story-item-top">
        <span class="story-num">${String(item.order).padStart(3, '0')}</span>
        <span>${escapeHtml(item.title)}</span>
      </div>
      ${snippetHtml}
    `;
    li.onclick = () => selectStory(item, false, searchQuery);
    ul.appendChild(li);
  });
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function filterStories() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  if (!q) {
    document.getElementById('matchCount').textContent = `${catalog.length} படைப்புகள்`;
    renderStoryList(catalog);
    return;
  }

  const matches = [];
  for (const item of catalog) {
    const titleMatch = item.title.toLowerCase().includes(q);
    let contentMatch = false;
    let snippet = '';

    const cached = fullCorpusCache[item.id];
    if (cached && cached.content) {
      const idx = cached.content.toLowerCase().indexOf(q);
      if (idx !== -1) {
        contentMatch = true;
        const start = Math.max(0, idx - 25);
        const end = Math.min(cached.content.length, idx + q.length + 35);
        snippet = cached.content.slice(start, end).replace(/\s+/g, ' ');
      }
    }

    if (titleMatch || contentMatch) {
      matches.push({ ...item, _snippet: snippet });
    }
  }

  document.getElementById('matchCount').textContent = `${matches.length} பொருத்தம்`;
  renderStoryList(matches, q);
}

async function selectStory(item, bypassCache = false, highlightTerm = '') {
  stopSpeaking();
  currentStoryId = item.id;
  const activeQuery = highlightTerm || document.getElementById('searchInput').value.trim();
  renderStoryList(
    activeQuery ? Array.from(document.querySelectorAll('#storyList .story-item')).length ? catalog.filter(c => {
      const cached = fullCorpusCache[c.id];
      return c.title.toLowerCase().includes(activeQuery.toLowerCase()) || (cached && cached.content.toLowerCase().includes(activeQuery.toLowerCase()));
    }) : catalog : catalog,
    activeQuery
  );

  const titleEl = document.getElementById('storyTitle');
  const contentEl = document.getElementById('storyContent');
  const navEl = document.getElementById('pageNav');
  const badgeEl = document.getElementById('storyBadge');
  const wsLinkEl = document.getElementById('wikisourceLink');

  titleEl.textContent = item.title;

  // ஏற்கனவே நினைவகத்தில் இருந்தால் உடனடியாகக் காண்பித்தல்
  if (!bypassCache && fullCorpusCache[item.id] && fullCorpusCache[item.id].sections) {
    const cached = fullCorpusCache[item.id];
    currentSections = cached.sections;
    currentSectionIndex = 0;
    if (cached.url) wsLinkEl.href = cached.url;
    badgeEl.textContent = currentSections.length > 1 ? `மொத்தம் ${currentSections.length} பகுதிகள்` : 'முழுப் படைப்பு';
    navEl.style.display = currentSections.length > 1 ? 'flex' : 'none';
    renderCurrentSection(activeQuery);
    return;
  }

  contentEl.innerHTML = '<p>படைப்பு ஏற்றப்படுகிறது...</p>';
  navEl.style.display = 'none';

  try {
    const fetchUrl = bypassCache ? `${item.download_url}?t=${Date.now()}` : item.download_url;
    const response = await fetch(fetchUrl, bypassCache ? { cache: 'no-store' } : {});
    if (!response.ok) throw new Error(`HTTP பிழை: ${response.status}`);
    const data = await response.json();

    titleEl.textContent = data.title || item.title;
    if (data.url) wsLinkEl.href = data.url;

    currentSections = Array.isArray(data.sections) && data.sections.length > 0
      ? data.sections
      : ['இந்தப் படைப்பின் உரைப்பகுதி காலியாக உள்ளது.'];
    currentSectionIndex = 0;

    fullCorpusCache[item.id] = {
      title: data.title || item.title,
      content: currentSections.join('\n\n'),
      sections: currentSections,
      url: data.url || ''
    };

    badgeEl.textContent = currentSections.length > 1 ? `மொத்தம் ${currentSections.length} பகுதிகள்` : 'முழுப் படைப்பு';
    navEl.style.display = currentSections.length > 1 ? 'flex' : 'none';

    renderCurrentSection(activeQuery);
  } catch (err) {
    contentEl.innerHTML = `<p style="color:#b91c1c;">படைப்பை ஏற்ற முடியவில்லை: ${err.message}</p>`;
  }
}

function reloadCurrentStory() {
  const item = catalog.find(s => s.id === currentStoryId);
  if (item) selectStory(item, true);
}

function renderCurrentSection(highlightTerm = '') {
  const contentEl = document.getElementById('storyContent');
  const rawText = currentSections[currentSectionIndex] || '';

  if (highlightTerm && rawText.toLowerCase().includes(highlightTerm.toLowerCase())) {
    const idx = rawText.toLowerCase().indexOf(highlightTerm.toLowerCase());
    const textBefore = rawText.slice(0, idx);
    const sectionOffset = textBefore.split(/\n\s*\n/).length - 1;
    const targetChunk = Math.floor(sectionOffset / 10);
    if (targetChunk > 0 && currentSections.length === 1) {
      currentSectionIndex = targetChunk;
    }
  }

  const paragraphs = rawText.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const safeHighlight = highlightTerm ? highlightTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
  const hlRegex = safeHighlight ? new RegExp(`(${safeHighlight})`, 'gi') : null;

  contentEl.innerHTML = paragraphs
    .map(p => {
      let safeP = escapeHtml(p.trim()).replace(/\n/g, '<br>');
      if (hlRegex) {
        safeP = safeP.replace(hlRegex, '<mark class="hl">$1</mark>');
      }
      return `<p>${safeP}</p>`;
    })
    .join('');

  if (currentSections.length > 1) {
    document.getElementById('pageIndicator').textContent = `பகுதி ${currentSectionIndex + 1} / ${currentSections.length}`;
    document.getElementById('prevBtn').disabled = currentSectionIndex === 0;
    document.getElementById('nextBtn').disabled = currentSectionIndex === currentSections.length - 1;
  }
  document.querySelector('.reader-panel').scrollTop = 0;
}

function changeSection(delta) {
  stopSpeaking();
  const nextIdx = currentSectionIndex + delta;
  if (nextIdx >= 0 && nextIdx < currentSections.length) {
    currentSectionIndex = nextIdx;
    renderCurrentSection(document.getElementById('searchInput').value.trim());
  }
}

function changeFontSize(delta) {
  fontSizeRem = Math.min(1.8, Math.max(0.9, +(fontSizeRem + delta).toFixed(2)));
  document.documentElement.style.setProperty('--reader-font-size', fontSizeRem + 'rem');
}
