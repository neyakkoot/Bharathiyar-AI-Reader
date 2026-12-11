# 🪔 மகாகவி பாரதியார் படைப்புகள் — வாசிப்பு, ஆய்வு & படைப்பாக்க ஏஐ தளம்
# Mahakavi Bharathiyar Works — AI Literary Reader, Study & Creative Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-8b1e1e?style=for-the-badge)](https://neyakkoot.github.io/Bharathiyar-AI-Reader/)
[![Source](https://img.shields.io/badge/Data%20Source-Tamil%20Wikisource-d97706?style=for-the-badge)](https://ta.wikisource.org/wiki/%E0%AE%AA%E0%AE%BE%E0%AE%B0%E0%AE%A4%E0%AE%BF%E0%AE%AF%E0%AE%BE%E0%AE%B0%E0%AF%8D_%E0%AE%95%E0%AE%A4%E0%AF%88%E0%AE%95%E0%AE%B3%E0%AF%8D)
[![License](https://img.shields.io/badge/License-CC%20BY--SA%204.0-166534?style=for-the-badge)](https://creativecommons.org/licenses/by-sa/4.0/)

மகாகவி சுப்பிரமணிய பாரதியாரின் பிறந்தநாள் (திசம்பர் 11) சிறப்பு வெளியீடாக உருவாக்கப்பட்ட இத்தளம், தமிழ் விக்கிமூலம் மற்றும் மதுரைத் திட்டத் தொகுப்புகளில் உள்ள பாரதியாரின் படைப்புகளை API Key இல்லாமலேயே இயங்கும் உள்ளூர் தமிழ் இலக்கிய ஆய்வுப் பொறி, நவீன செய்யறிவு (AI), மொழியியல் கருவிகள் மற்றும் தமிழ் உரை-ஒலி மாற்றம் (Text-to-Speech) ஆகியவற்றுடன் இணைத்து வாசிக்கவும், ஆய்வு செய்யவும், புதிய படைப்புகளை உருவாக்கவும் உதவும் திறந்தநிலை இணையச் செயலியாகும்.

Launched as a special tribute for Mahakavi Subramania Bharathiyar's Birth Anniversary (December 11), this open-source web application integrates Bharathiyar's literary works from Tamil Wikisource and Project Madurai with a Zero-Key Local Tamil Literary Engine, Generative AI, Linguistic Research Tools, and Tamil Text-to-Speech (TTS) for interactive reading, prosody analysis, and AI-assisted creative writing.

---

## 🌐 நேரடி இணையத்தளம் | Live Application

👉 **[https://neyakkoot.github.io/Bharathiyar-AI-Reader/](https://neyakkoot.github.io/Bharathiyar-AI-Reader/)**

---

## 🌐 தரவு உருவாக்கம் | .JSON Converter

👉 **[Google Colab — Wikisource to JSON Extractor](https://colab.research.google.com/drive/1sHeDXxGWZLB0mEmzFY7vy6nGsiJDl8uL#scrollTo=cbhzoei2ruaw)**

---

## ✨ சிறப்பம்சங்கள் | Key Features

### 1. தமிழ்
* **API Key இல்லாமலும் இயங்கும் உள்ளூர் ஆய்வுப் பொறி (Zero-Key Local Engine):** எந்தவொரு API Key-உம் இன்றி, 100% மூலத் தரவுகளின் அடிப்படையில் யாப்பு, சந்தம், அடி அமைப்பு, எதுகை-மோனைப் பகுப்பாய்வு மற்றும் பாரதியார் நடையில் புதிய கவிதை/உரைநடை உருவாக்கும் வசதி.
* **தமிழ் மொழியியல் ஆய்வுக் கருவிகள் (Linguistic Tools):** முழுத் தொகுப்பிலும் தேடும் **சொல் தேடுபொறி**, பாடல் வரிகளுடன் காட்டும் **தொடரடைவு (Concordance)**, மற்றும் இலக்கியச் சூழல் விளக்கம் தரும் **சொற்பொருள் அகராதி**.
* **முழுத் தொகுப்பு அட்டவணை & தேடல்:** `books.json/Data` கோப்புறையில் உள்ள அனைத்து JSON படைப்புகளையும் பின்னணியில் அட்டவணைப்படுத்தி, தலைப்பு மற்றும் உள்ளடக்கச் சொற்கள் வழியே உடனடியாகத் தேடி வண்ணக்குறியீட்டுடன் (Highlight) காட்டும் வசதி.
* **தமிழ் ஒலி வாசிப்பு & குரல்வழித் தட்டச்சு (Tamil TTS & Voice Input):** ஆண் மற்றும் பெண் குரல் தேர்வுகளுடன் படைப்புகளையும் ஏஐ ஆய்வு அட்டைகளையும் ஒலியாகக் கேட்கும் (`🔊` / `⏹`) வசதி மற்றும் தமிழ் குரல்வழித் தட்டச்சு (`🎤` Speech-to-Text).
* **பல்துறை ஏஐ இலக்கிய ஆய்வு (Optional Gemini / Groq API):** கவிதை, கதை, புதினம், கட்டுரை, வரலாறு ஆகிய 5 வடிவங்களில் Google Gemini அல்லது Groq API வழியாக இலக்கணப் பிழையற்ற ஆழமான ஆய்வு செய்யும் வசதி.
* **நெகிழ்வான திரை அமைப்பு & தனியுரிமை:** கணினி மற்றும் அலைபேசித் திரைகளுக்கேற்ப தானாகச் சீரமையும் வடிவமைப்பு (Responsive UI) மற்றும் பயனர்களின் API Key உலாவியின் `sessionStorage`-இல் மட்டுமே பாதுகாப்பாகச் சேமிக்கப்படும் கட்டமைப்பு.

### 2. English
* **Zero-Key Local Tamil Literary & Prosody Engine:** Works out-of-the-box without requiring any API key—providing 100% source-grounded prosody analysis (Metrical structure, *Edhugai*, *Monai*) and style-based creative generation.
* **Tamil Linguistic Research Suite:** Built-in **Corpus Word Search**, **Concordance (`தொடரடைவு`)**, and **Contextual Literary Dictionary (`சொற்பொருள் அகராதி`)** across the entire digitized collection.
* **Full-Text Background Indexing & Search:** Automatically indexes all JSON works in `books.json/Data` for instant title and full-text keyword search with inline snippet previews and highlighting.
* **Tamil Text-to-Speech & Voice Typing:** Expressive Tamil male/female speech synthesis (`🔊` / `⏹`) for both literary works and AI study cards, paired with browser-based Tamil voice input (`🎤`).
* **Genre-Specific AI Analysis (Optional Gemini / Groq):** Supports deep literary analysis and creative writing across five genres—Poetry (`கவிதை`), Short Story (`கதை`), Novel (`புதினம்`), Essay (`கட்டுரை`), and History (`வரலாறு`)—with strict Tamil grammatical constraints.
* **Modular Architecture & Client-Side Privacy:** Clean separation of HTML, CSS, and modular JavaScript components, with optional user API keys stored strictly in browser `sessionStorage`.

---

## 📂 கோப்புக் கட்டமைப்பு | Repository Structure

```text
Bharathiyar-AI-Reader/
├── index.html                  # முதன்மை இணையச் செயலி (HTML கட்டமைப்பு & ஒருங்கிணைப்பு)
├── README.md                   # திட்ட ஆவணம் (தமிழ் & ஆங்கிலம்)
├── css/
│   └── style.css               # வண்ணங்கள், அட்டை வடிவமைப்பு & நெகிழ்வான திரை (Responsive CSS)
├── js/
│   ├── state.js                # பொது நிலை மாறிகள், தரவுப் பாதை & இலக்கிய வினாக்கள்
│   ├── reader.js               # வாசிப்புப் பகுதி, எழுத்துச் சுத்திகரிப்பு & முழுத் தேடல் பட்டியல்
│   ├── speech.js               # தமிழ் ஒலி வாசிப்பு (TTS) & குரல்வழித் தட்டச்சு (STT)
│   ├── linguistics.js          # யாப்பு-சந்தப் பகுப்பாய்வு, உள்ளூர் ஆய்வுப் பொறி & தொடரடைவு
│   ├── ai-engine.js            # Google Gemini & Groq API இணைப்புப் பொறி
│   └── app.js                  # பயனர் இடைமுகம், ஆய்வு அட்டைகள் & தொடக்கச் செயல்பாடு
└── books.json/
    └── Data/                   # தமிழ் விக்கிமூலத்திலிருந்து பெறப்பட்ட JSON படைப்புகள்
        ├── 001_*.json
        ├── 002_*.json
        └── ...

---

## 👨‍🏫 தள உருவாக்கம் & வடிவமைப்பு | Author & Maintainer

முனைவர் சத்தியராசு தங்கச்சாமி (Dr. Sathiyaraj Thangasamy)

தமிழ் உதவிப்பேராசிரியர்

ஶ்ரீ கிருஷ்ணா ஆதித்யா கலை மற்றும் அறிவியல் கல்லூரி

கோயமுத்தூர் - 641042, தமிழ்நாடு, இந்தியா.

செல்பேசி: +91 9600370671
---
