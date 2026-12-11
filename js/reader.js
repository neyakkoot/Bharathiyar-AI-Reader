// ==========================================
// 2. வாசிப்புப் பகுதி & தேடல் பட்டியல் (reader.js)
// ==========================================
function cleanTamilText(rawText) {
  if (!rawText) return '';
  return rawText
    .replace(/(^|\n)\s*([\u0B80-\u0BFF][\u0BBE-\u0BCD\u0BD7]?)\s*\n+\s*([\u0B80-\u0BFF])/g, '$1$2$3')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractTextFromJsonObj(obj) {
  if (typeof obj === 'string') return obj;
  if (obj.content && typeof obj.content === 'string' && obj.content.trim()) return obj.content;
  if (obj.text && typeof obj.text === 'string' && obj.text.trim()) return obj.text;
  if (Array.isArray(obj.paragraphs) && obj.paragraphs.length > 0) return obj.paragraphs.join('\n\n');
  if (Array.isArray(obj.lines) && obj.lines.length > 0) return obj.lines.join('\n');
  return '';
}

async function indexAllFilesInBackground() {
  const statusEl = document.getElementById('indexProgress');
  const batchSize = 8;

  for (let i = 0; i < catalog.length; i += batchSize) {
    const batch = catalog.slice(i, i + batchSize);
    await Promise.all(batch.map(async (item) => {
      if (fullCorpusCache[item.id]) return;
      try {
        const cacheBuster = `?v=${Date.now()}`;
        let res = await fetch(encodeURI(item.file) + cacheBuster, { cache: 'no-store' });
        if (!res.ok && item.download_url) {
          res = await fetch(item.download_url + cacheBuster, { cache: 'no-store' });
        }
        const data = await res.json();
        const text = cleanTamilText(extractTextFromJsonObj(data));
        fullCorpusCache[item.id] = {
          id: item.id,
          order: item.order,
          title: data.title || item.title,
          book: data.book || '',
          content: text,
          source_url: data.source_url || WIKISOURCE_MAIN_URL
        };
      } catch (e) {}
      indexedCount++;
    }));

    statusEl.textContent = indexedCount >= catalog.length
      ? `✅ ${catalog.length} படைப்புகளும் தேடலுக்குத் தயார்`
      : `⏳ அட்டவணைப்படுத்தப்படுகிறது (${indexedCount}/${catalog.length})...`;

    if (document.getElementById('searchInput').value.trim()) {
      filterStories();
    }
  }
}

function filterStories() {
  const rawQ = document.getElementById('searchInput').value.trim();
  const q = rawQ.toLowerCase();
  lastSearchKeyword = rawQ;

  if (!q) {
    document.getElementById('matchCount').textContent = `${catalog.length} படைப்புகள்`;
    renderStoryList(catalog.map(c => ({ ...c, snippet: '' })));
    if (sections.length > 0) renderCurrentSection();
    return;
  }

  const results = [];
  for (const item of catalog) {
    const titleMatch = item.title.toLowerCase().includes(q) || String(item.order).includes(q);
    const cached = fullCorpusCache[item.id];
    let snippet = '';
    let contentMatch = false;

    if (cached && cached.content) {
      const idx = cached.content.toLowerCase().indexOf(q);
      if (idx !== -1) {
        contentMatch = true;
        const start = Math.max(0, idx - 25);
        const end = Math.min(cached.content.length, idx + q.length + 45);
        snippet = (start > 0 ? '...' : '') + cached.content.slice(start, end).replace(/\n+/g, ' ') + (end < cached.content.length ? '...' : '');
      }
    }

    if (titleMatch || contentMatch) {
      results.push({ ...item, snippet });
    }
  }

  document.getElementById('matchCount').textContent = `${results.length} பொருத்தங்கள்`;
  renderStoryList(results);
}

function renderStoryList(list) {
  const ul = document.getElementById('storyList');
  ul.innerHTML = '';
  if (list.length === 0) {
    ul.innerHTML = '<li style="font-size:0.82rem; color:#6b7280; padding:0.5rem;">பொருத்தமான படைப்புகள் இல்லை.</li>';
    return;
  }

  list.forEach(item => {
    const li = document.createElement('li');
    li.className = 'story-item' + (activeMeta && activeMeta.id === item.id ? ' active' : '');

    const topDiv = document.createElement('div');
    topDiv.className = 'story-item-top';
    topDiv.innerHTML = `<span class="story-num">${String(item.order).padStart(3, '0')}</span><span>${item.title}</span>`;
    li.appendChild(topDiv);

    if (item.snippet) {
      const snipDiv = document.createElement('div');
      snipDiv.className = 'story-snippet';
      snipDiv.textContent = item.snippet;
      li.appendChild(snipDiv);
    }

    li.onclick = () => selectStory(item, true);
    ul.appendChild(li);
  });
}

function reloadCurrentStory() {
  if (activeMeta) selectStory(activeMeta, false);
}

async function selectStory(item, autoCloseSidebar = true) {
  stopSpeaking();
  resetAllCardSpeakButtons();
  activeMeta = item;
  if (autoCloseSidebar) toggleSidebar(false);

  document.getElementById('storyTitle').textContent = item.title;
  document.getElementById('storyContent').textContent = 'படைப்பு ஏற்றப்படுகிறது...';
  document.getElementById('pageNav').style.display = 'none';

  try {
    const cacheBuster = `?v=${Date.now()}`;
    let res = await fetch(encodeURI(item.file) + cacheBuster, { cache: 'no-store' });
    if (!res.ok && item.download_url) {
      res = await fetch(item.download_url + cacheBuster, { cache: 'no-store' });
    }
    const data = await res.json();
    const cleaned = cleanTamilText(extractTextFromJsonObj(data));
    fullCorpusCache[item.id] = {
      id: item.id,
      order: item.order,
      title: data.title || item.title,
      book: data.book || '',
      content: cleaned,
      source_url: data.source_url || WIKISOURCE_MAIN_URL
    };
    parseStoryData(data, item);
  } catch (err) {
    document.getElementById('storyContent').textContent = 'கோப்பை ஏற்றுவதில் பிழை: ' + err.message;
  }
}

function parseStoryData(data, item) {
  sections = [];
  const rawFull = extractTextFromJsonObj(data);
  const fullText = cleanTamilText(rawFull);

  if (fullText.length > 4000) {
    const paragraphs = fullText.split('\n');
    let chunk = '';
    let part = 1;
    for (const p of paragraphs) {
      if ((chunk + p).length > 3500 && chunk.length > 0) {
        sections.push({ heading: `பகுதி ${part++}`, text: chunk.trim() });
        chunk = p + '\n';
      } else {
        chunk += p + '\n';
      }
    }
    if (chunk.trim()) sections.push({ heading: `பகுதி ${part}`, text: chunk.trim() });
  } else {
    sections.push({ heading: item.title, text: fullText });
  }

  document.getElementById('wikisourceLink').href = data.source_url || WIKISOURCE_MAIN_URL;
  currentSectionIdx = 0;
  renderCurrentSection();
}

function renderCurrentSection() {
  if (sections.length === 0) return;
  const sec = sections[currentSectionIdx];
  document.getElementById('storyBadge').textContent =
    sections.length > 1 ? `${sec.heading} (${currentSectionIdx + 1} / ${sections.length})` : 'முழுப் படைப்பு';

  const contentDiv = document.getElementById('storyContent');
  contentDiv.innerHTML = '';
  const paragraphs = sec.text.split(/\n+/).filter(line => line.trim().length > 0);
  const hlWord = lastSearchKeyword.trim();

  paragraphs.forEach(pText => {
    const p = document.createElement('p');
    if (hlWord && pText.toLowerCase().includes(hlWord.toLowerCase())) {
      const escaped = hlWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      p.innerHTML = pText.replace(new RegExp(`(${escaped})`, 'gi'), '<mark class="hl">$1</mark>');
    } else {
      p.textContent = pText.trim();
    }
    contentDiv.appendChild(p);
  });

  const nav = document.getElementById('pageNav');
  if (sections.length > 1) {
    nav.style.display = 'flex';
    document.getElementById('pageIndicator').textContent = `பகுதி ${currentSectionIdx + 1} / ${sections.length}`;
    document.getElementById('prevBtn').disabled = currentSectionIdx === 0;
    document.getElementById('nextBtn').disabled = currentSectionIdx === sections.length - 1;
  } else {
    nav.style.display = 'none';
  }
}

function changeSection(delta) {
  stopSpeaking();
  const next = currentSectionIdx + delta;
  if (next >= 0 && next < sections.length) {
    currentSectionIdx = next;
    renderCurrentSection();
  }
}

function changeFontSize(delta) {
  currentFontSize = Math.min(2.0, Math.max(0.95, currentFontSize + delta));
  document.documentElement.style.setProperty('--reader-font-size', currentFontSize + 'rem');
}
