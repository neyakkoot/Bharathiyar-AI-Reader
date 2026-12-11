// ==========================================
// 2. படைப்புப் பட்டியல், தேடல் & வாசிப்பான் (reader.js)
// ==========================================
const CORPUS_CACHE_STORAGE_KEY = 'bharathi_corpus_cache_v3';

function safeEscapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
}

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
  } catch (e) {}
}

async function indexAllFilesInBackground() {
  const progressEl = document.getElementById('indexProgress');

  if (loadCachedCorpusFromStorage() && Object.keys(fullCorpusCache).length >= catalog.length) {
    isCorpusIndexed = true;
    if (progressEl) progressEl.textContent = `✅ ${catalog.length} படைப்புகளும் தேடலுக்குத் தயார்`;
    return;
  }

  let loaded = Object.keys(fullCorpusCache).length;
  const pendingItems = catalog.filter(item => !fullCorpusCache[item.id]);

  const BATCH_SIZE = 20;
  for (let i = 0; i < pendingItems.length; i += BATCH_SIZE) {
    const batch = pendingItems.slice(i, i + BATCH_SIZE);
    await Promise.all(batch.map(async (item) => {
      try {
        const res = await fetch(item.download_url);
        if (res.ok) {
          const data = await res.json();
          const sections = Array.isArray(data.sections) ? data.sections : [data.content || ''];
          fullCorpusCache[item.id] = {
            title: data.title || item.title,
            content: sections.join('\n\n'),
            sections: sections,
            url: data.url || ''
          };
        }
      } catch (e) {}
      loaded++;
    }));

    if (progressEl) {
      progressEl.textContent = `அட்டவணை: ${Math.min(loaded, catalog.length)} / ${catalog.length}`;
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
  if (!ul) return;
  ul.innerHTML = '';

  if (!Array.isArray(items) || items.length === 0) {
    ul.innerHTML = '<li class="story-item">படைப்புகள் ஏதும் கண்டறியப்படவில்லை.</li>';
    return;
  }

  const fragment = document.createDocumentFragment();
  items.forEach((item, idx) => {
    const li = document.createElement('li');
    li.className = 'story-item' + (item.id === currentStoryId ? ' active' : '');

    const numStr = String(item.order || (idx + 1)).padStart(3, '0');
    let snippetHtml = '';
    if (searchQuery && item._snippet) {
      snippetHtml = `<div class="story-snippet">"...${safeEscapeHtml(item._snippet)}..."</div>`;
    }

    li.innerHTML = `
      <div class="story-item-top">
        <span class="story-num">${numStr}</span>
        <span>${safeEscapeHtml(item.title)}</span>
      </div>
      ${snippetHtml}
    `;
    li.onclick = () => selectStory(item, false, searchQuery);
    fragment.appendChild(li);
  });
  ul.appendChild(fragment);
}

function filterStories() {
  const inputEl = document.getElementById('searchInput');
  const q = inputEl ? inputEl.value.trim().toLowerCase() : '';
  if (!q) {
    document.getElementById('matchCount').textContent = `${catalog.length} படைப்புகள்`;
    renderStoryList(catalog);
    return;
  }

  const matches = [];
  for (const item of catalog) {
    const titleMatch = (item.title || '').toLowerCase().includes(q);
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
  if (!item) return;
  if (typeof stopSpeaking === 'function') stopSpeaking();
  currentStoryId = item.id;

  const searchEl = document.getElementById('searchInput');
  const activeQuery = highlightTerm || (searchEl ? searchEl.value.trim() : '');

  // இடதுபுறப் பட்டியலில் தேர்ந்தெடுக்கப்பட்ட உருப்படியை மட்டும் ஒளிரச் செய்தல் (முழுப் பட்டியலையும் மீண்டும் வரையாமல்)
  document.querySelectorAll('#storyList .story-item').forEach(el => {
    const numSpan = el.querySelector('.story-num');
    const isMatch = numSpan && numSpan.textContent === String(item.order).padStart(3, '0');
    el.classList.toggle('active', Boolean(isMatch));
  });

  const titleEl = document.getElementById('storyTitle');
  const contentEl = document.getElementById('storyContent');
  const navEl = document.getElementById('pageNav');
  const badgeEl = document.getElementById('storyBadge');
  const wsLinkEl = document.getElementById('wikisourceLink');

  if (titleEl) titleEl.textContent = item.title;

  if (!bypassCache && fullCorpusCache[item.id] && Array.isArray(fullCorpusCache[item.id].sections)) {
    const cached = fullCorpusCache[item.id];
    currentSections = cached.sections;
    currentSectionIndex = 0;
    if (cached.url && wsLinkEl) wsLinkEl.href = cached.url;
    if (badgeEl) badgeEl.textContent = currentSections.length > 1 ? `மொத்தம் ${currentSections.length} பகுதிகள்` : 'முழுப் படைப்பு';
    if (navEl) navEl.style.display = currentSections.length > 1 ? 'flex' : 'none';
    renderCurrentSection(activeQuery);
    return;
  }

  if (contentEl) contentEl.innerHTML = '<p>படைப்பு ஏற்றப்படுகிறது...</p>';
  if (navEl) navEl.style.display = 'none';

  try {
    const fetchUrl = bypassCache ? `${item.download_url}?t=${Date.now()}` : item.download_url;
    const response = await fetch(fetchUrl, bypassCache ? { cache: 'no-store' } : {});
    if (!response.ok) throw new Error(`HTTP பிழை: ${response.status}`);
    const data = await response.json();

    if (titleEl) titleEl.textContent = data.title || item.title;
    if (data.url && wsLinkEl) wsLinkEl.href = data.url;

    currentSections = Array.isArray(data.sections) && data.sections.length > 0
      ? data.sections
      : [data.content || 'இந்தப் படைப்பின் உரைப்பகுதி காலியாக உள்ளது.'];
    currentSectionIndex = 0;

    fullCorpusCache[item.id] = {
      title: data.title || item.title,
      content: currentSections.join('\n\n'),
      sections: currentSections,
      url: data.url || ''
    };

    if (badgeEl) badgeEl.textContent = currentSections.length > 1 ? `மொத்தம் ${currentSections.length} பகுதிகள்` : 'முழுப் படைப்பு';
    if (navEl) navEl.style.display = currentSections.length > 1 ? 'flex' : 'none';

    renderCurrentSection(activeQuery);
  } catch (err) {
    if (contentEl) contentEl.innerHTML = `<p style="color:#b91c1c;">படைப்பை ஏற்ற முடியவில்லை: ${safeEscapeHtml(err.message)}</p>`;
  }
}

function reloadCurrentStory() {
  const item = catalog.find(s => s.id === currentStoryId);
  if (item) selectStory(item, true);
}

function renderCurrentSection(highlightTerm = '') {
  const contentEl = document.getElementById('storyContent');
  if (!contentEl) return;
  const rawText = currentSections[currentSectionIndex] || '';

  const paragraphs = rawText.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const safeHighlight = highlightTerm ? highlightTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
  const hlRegex = safeHighlight ? new RegExp(`(${safeHighlight})`, 'gi') : null;

  contentEl.innerHTML = paragraphs
    .map(p => {
      let safeP = safeEscapeHtml(p.trim()).replace(/\n/g, '<br>');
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
  const panel = document.querySelector('.reader-panel');
  if (panel) panel.scrollTop = 0;
}

function changeSection(delta) {
  if (typeof stopSpeaking === 'function') stopSpeaking();
  const nextIdx = currentSectionIndex + delta;
  if (nextIdx >= 0 && nextIdx < currentSections.length) {
    currentSectionIndex = nextIdx;
    const searchEl = document.getElementById('searchInput');
    renderCurrentSection(searchEl ? searchEl.value.trim() : '');
  }
}

function changeFontSize(delta) {
  fontSizeRem = Math.min(1.8, Math.max(0.9, +(fontSizeRem + delta).toFixed(2)));
  document.documentElement.style.setProperty('--reader-font-size', fontSizeRem + 'rem');
}
