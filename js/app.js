// ==========================================
// 6. பயனர் இடைமுகம் & தொடக்கச் செயல்பாடு (app.js)
// ==========================================
function switchViewTab(viewName) {
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.nav-pill').forEach(btn => btn.classList.remove('active'));

  const targetView = document.getElementById(`view-${viewName}`);
  const targetTab = document.getElementById(`tab-${viewName}`);
  if (targetView) targetView.classList.add('active');
  if (targetTab) targetTab.classList.add('active');

  if (viewName === 'glossary') {
    buildGlossaryFromCorpus();
  }
}

function selectGenreCard(genre, cardEl) {
  switchViewTab('reader');
  document.querySelectorAll('.mini-genre-card').forEach(c => c.classList.remove('active'));
  if (cardEl) cardEl.classList.add('active');

  const genreButtons = Array.from(document.querySelectorAll('.genre-btn'));
  const matchingBtn = genreButtons.find(b => b.textContent.includes(genre));
  setGenre(genre, matchingBtn);

  const workspace = document.getElementById('reader-workspace');
  if (workspace) workspace.scrollIntoView({ behavior: 'smooth' });
}

function setGenre(genre, btnEl) {
  selectedGenre = genre;
  document.querySelectorAll('.genre-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  renderQuickPrompts();
}

function renderQuickPrompts() {
  const container = document.getElementById('quickPromptsContainer');
  container.innerHTML = '';
  (GENRE_PROMPTS[selectedGenre] || GENRE_PROMPTS['கவிதை']).forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.textContent = item.label;
    btn.onclick = () => askQuick(item.q);
    container.appendChild(btn);
  });
}

function toggleSidebar(forceState) {
  switchViewTab('reader');
  const container = document.getElementById('appContainer');
  const btn = document.getElementById('sidebarToggleBtn');
  const shouldOpen = typeof forceState === 'boolean' ? forceState : !container.classList.contains('sidebar-open');
  container.classList.toggle('sidebar-open', shouldOpen);
  btn.classList.toggle('active-toggle', shouldOpen);
}

function toggleAiExpand(forceExpand) {
  const container = document.getElementById('appContainer');
  const btn = document.getElementById('aiExpandBtn');
  const shouldExpand = typeof forceExpand === 'boolean' ? forceExpand : !container.classList.contains('ai-expanded');
  if (shouldExpand) {
    container.classList.add('ai-expanded');
    container.classList.remove('sidebar-open');
    document.getElementById('sidebarToggleBtn').classList.remove('active-toggle');
    btn.textContent = '⤡ சுருக்கு';
  } else {
    container.classList.remove('ai-expanded');
    btn.textContent = '⤢ விரிவாக்கு';
  }
}

function appendUserMessage(text) {
  const box = document.getElementById('chatBox');
  const div = document.createElement('div');
  div.className = 'msg user';
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function appendGeminiStudyCard(initialText = '', groundingInfo = '🛡️ 100% ஏற்றப்பட்ட JSON மூலத் தரவுகளின் அடிப்படையில்', badgeLabel = '✨ செமினி ஆய்வு') {
  const box = document.getElementById('chatBox');

  const card = document.createElement('div');
  card.className = 'ai-study-card';

  const topbar = document.createElement('div');
  topbar.className = 'ai-card-topbar';

  const badge = document.createElement('span');
  badge.className = 'gemini-badge';
  badge.textContent = badgeLabel;

  const actions = document.createElement('div');
  actions.className = 'card-action-btns';

  const bodyDiv = document.createElement('div');
  bodyDiv.className = 'ai-card-body';
  bodyDiv.textContent = initialText;

  const speakCardBtn = document.createElement('button');
  speakCardBtn.className = 'mini-icon-btn card-speak-btn';
  speakCardBtn.title = 'இப்பதிலை ஒலியாகக் கேட்க / நிறுத்த';
  speakCardBtn.textContent = '🔊';
  speakCardBtn.onclick = () => toggleCardSpeak(bodyDiv.textContent, speakCardBtn);

  const copyCardBtn = document.createElement('button');
  copyCardBtn.className = 'mini-icon-btn';
  copyCardBtn.title = 'இப்பதிலை நகலெடுக்க';
  copyCardBtn.textContent = '📋';
  copyCardBtn.onclick = () => {
    navigator.clipboard.writeText(bodyDiv.textContent);
    copyCardBtn.textContent = '✅';
    setTimeout(() => { copyCardBtn.textContent = '📋'; }, 1500);
  };

  actions.appendChild(speakCardBtn);
  actions.appendChild(copyCardBtn);
  topbar.appendChild(badge);
  topbar.appendChild(actions);

  const footerTag = document.createElement('div');
  footerTag.className = 'grounding-tag';
  footerTag.textContent = groundingInfo;

  card.appendChild(topbar);
  card.appendChild(bodyDiv);
  card.appendChild(footerTag);

  box.appendChild(card);
  box.scrollTop = box.scrollHeight;
  return bodyDiv;
}

function askQuick(q) {
  document.getElementById('userQuery').value = q;
  sendMessage();
}

function updateApiStatusBadge() {
  const btn = document.getElementById('apiSettingsBtn');
  const hasKey = Boolean(sessionStorage.getItem('bharathi_ai_key'));
  btn.textContent = hasKey ? '✅ ஏஐ இணைக்கப்பட்டுள்ளது' : '⚡ உள்ளூர் ஆய்வு (API)';
  btn.classList.toggle('connected', hasKey);
}

function openSettings() {
  document.getElementById('aiProvider').value = (sessionStorage.getItem('bharathi_ai_provider') === 'groq') ? 'groq' : 'gemini-auto';
  document.getElementById('apiKeyInput').value = sessionStorage.getItem('bharathi_ai_key') || '';
  document.getElementById('settingsModal').classList.add('open');
}

function closeSettings() {
  document.getElementById('settingsModal').classList.remove('open');
}

function saveSettings() {
  const provider = document.getElementById('aiProvider').value;
  const key = document.getElementById('apiKeyInput').value.trim();
  if (key) {
    sessionStorage.setItem('bharathi_ai_provider', provider);
    sessionStorage.setItem('bharathi_ai_key', key);
  } else {
    sessionStorage.removeItem('bharathi_ai_key');
  }
  updateApiStatusBadge();
  closeSettings();
}

function clearSettings() {
  sessionStorage.removeItem('bharathi_ai_key');
  sessionStorage.removeItem('bharathi_ai_provider');
  document.getElementById('apiKeyInput').value = '';
  updateApiStatusBadge();
  closeSettings();
}

async function initApp() {
  updateApiStatusBadge();
  renderQuickPrompts();
  renderSyllableMatrix();
  appendGeminiStudyCard(
    'வணக்கம்! API Key இல்லாமலேயே இத்தளத்தின் உள்ளூர் தமிழ் இலக்கிய & யாப்பு ஆய்வுப் பொறி உடனடியாகப் பதிலளிக்கத் தயாராக உள்ளது.\n\nதிரையில் உள்ள படைப்பின் யாப்பு, சந்தம், எதுகை-மோனை, சொற்பொருள் அல்லது மூல வரிகளை இப்போதே கேட்டு அறியலாம்!',
    '🛡️ API Key இல்லாமலும் இயங்கும் 100% மூலத் தரவுப் பொறி',
    '✨ பாரதி இலக்கிய ஆய்வு'
  );

  // உலாவி நினைவகத்தில் ஏற்கனவே சேமிக்கப்பட்ட படைப்புப் பட்டியல் இருந்தால் உடனடியாக ஏற்றுதல்
  const cachedCatalogRaw = localStorage.getItem('bharathi_catalog_cache_v1');
  if (cachedCatalogRaw) {
    try {
      const parsedCatalog = JSON.parse(cachedCatalogRaw);
      if (Array.isArray(parsedCatalog) && parsedCatalog.length > 0) {
        catalog = parsedCatalog;
        document.getElementById('matchCount').textContent = `${catalog.length} படைப்புகள்`;
        renderStoryList(catalog);
        await selectStory(catalog[0], false);
      }
    } catch (e) {}
  }

  try {
    const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${DATA_FOLDER}`;
    const res = await fetch(apiUrl);
    if (!res.ok) throw new Error('GitHub கோப்புறையை அணுக முடியவில்லை');
    
    const files = await res.json();
    const freshCatalog = files
      .filter(f => /^\d{3}_.+\.json$/.test(f.name))
      .map(f => {
        const match = f.name.match(/^(\d{3})_(.+)\.json$/);
        return {
          id: `story-${match[1]}`,
          order: parseInt(match[1], 10),
          title: match[2].trim(),
          file: `${DATA_FOLDER}/${f.name}`,
          download_url: f.download_url
        };
      })
      .sort((a, b) => a.order - b.order);

    const isFirstLoad = catalog.length === 0;
    catalog = freshCatalog;
    try {
      localStorage.setItem('bharathi_catalog_cache_v1', JSON.stringify(catalog));
    } catch (e) {}

    document.getElementById('matchCount').textContent = `${catalog.length} படைப்புகள்`;
    renderStoryList(catalog);

    if (isFirstLoad && catalog.length > 0) {
      await selectStory(catalog[0], false);
    }

  } catch (e) {
    if (catalog.length === 0) {
      document.getElementById('storyTitle').textContent = 'கோப்புகளை ஏற்ற முடியவில்லை';
      document.getElementById('storyContent').textContent = 'பிழை: ' + e.message;
      return;
    }
  }

  // பின்னணியில் விரைவாக அட்டவணைப்படுத்தி அருஞ்சொற்களஞ்சியத்தை உருவாக்குதல்
  indexAllFilesInBackground().then(() => {
    buildGlossaryFromCorpus();
  });
}

initApp();
