# 🪔 மகாகவி பாரதியார் படைப்புகள் — வாசிப்பு, ஆய்வு & படைப்பாக்க ஏஐ தளம்
# Mahakavi Bharathiyar Works — AI Literary Reader, Study & Creative Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-8b1e1e?style=for-the-badge)](https://neyakkoot.github.io/Bharathiyar-AI-Reader/)
[![Source](https://img.shields.io/badge/Data%20Source-Tamil%20Wikisource-d97706?style=for-the-badge)](https://ta.wikisource.org/wiki/%E0%AE%AA%E0%AE%BE%E0%AE%B0%E0%AE%A4%E0%AE%BF%E0%AE%AF%E0%AE%BE%E0%AE%B0%E0%AF%8D_%E0%AE%95%E0%AE%A4%E0%AF%88%E0%AE%95%E0%AE%B3%E0%AF%8D)
[![License](https://img.shields.io/badge/License-CC%20BY--SA%204.0-166534?style=for-the-badge)](https://creativecommons.org/licenses/by-sa/4.0/)

மகாகவி சுப்பிரமணிய பாரதியாரின் பிறந்தநாள் (திசம்பர் 11) சிறப்பு வெளியீடாக உருவாக்கப்பட்ட இத்தளம், தமிழ் விக்கிமூலத்தில் உள்ள பாரதியாரின் படைப்புகளை நவீன செய்யறிவு (AI), தமிழ் உரை-ஒலி மாற்றம் (Text-to-Speech) ஆகியவற்றுடன் இணைத்து வாசிக்கவும், இலக்கிய ஆய்வு செய்யவும், பாரதியார் பாணியில் புதிய படைப்புகளை உருவாக்கவும் உதவும் திறந்தநிலை இணையச் செயலியாகும்.

Launched as a special tribute for Mahakavi Subramania Bharathiyar's Birth Anniversary (December 11), this open-source web application integrates Bharathiyar's literary works from Tamil Wikisource with Generative AI and Tamil Text-to-Speech (TTS) for interactive reading, literary analysis, and AI-assisted creative writing.

---

## 🌐 நேரடி இணையத்தளம் | Live Application

👉 **[https://neyakkoot.github.io/Bharathiyar-AI-Reader/](https://neyakkoot.github.io/Bharathiyar-AI-Reader/)**
---

## 🌐 தரவு உருவாக்கம் | .JSON Converter
👉 **[https://colab.research.google.com/drive/1sHeDXxGWZLB0mEmzFY7vy6nGsiJDl8uL#scrollTo=cbhzoei2ruaw)**
---

## ✨ சிறப்பம்சங்கள் | Key Features

### 1. தமிழ்
* **தமிழ் விக்கிமூலத் தொகுப்பு:** `books.json/Data` கோப்புறையில் உள்ள JSON தரவுகளிலிருந்து படைப்புகளைத் தானாகப் பட்டியலிட்டு, அத்தியாயம் / பகுதி வாரியாக வாசிக்கும் வசதி.
* **நெகிழ்வான திரை அமைப்பு (Responsive & Focus UI):** வாசிப்பிற்கு இடையூறின்றி இயல்புநிலையில் சுருங்கிய படைப்புப் பட்டியல் (`☰ பட்டியல்`) மற்றும் ஏஐ ஆய்வின்போது விரிவடையும் ஏஐ பலகை (`⤢ விரிவாக்கு`).
* **தமிழ் ஒலி வாசிப்பு (Tamil TTS):** ஆண் மற்றும் பெண் குரல் தேர்வுகளுடன், நிறுத்தற்குறிகளுக்கு (வினா, உணர்ச்சி, உரையாடல்) ஏற்ப ஏற்ற இறக்கத்துடன் வாசிக்கும் வசதி.
* **பல்துறை ஏஐ இலக்கிய ஆய்வு:** கவிதை, கதை, புதினம், கட்டுரை, வரலாறு ஆகிய 5 வடிவங்களில் பாரதியார் படைப்புகளை ஆய்வு செய்யும் வசதி.
* **ஏஐ படைப்பாக்கம் (Style Imitation & Creative Writing):** திரையில் உள்ள பாரதியார் பாடல்/கதையின் யாப்பு, சந்தம், நடையை மாதிரியாகக் கொண்டு புதிய படைப்புகளை எழுதுதல் மற்றும் புதிய தலைப்புகளில் பாரதியார் பாணியில் படைப்புகளை உருவாக்குதல்.
* **முழுமையான தனியுரிமை (Client-Side Privacy):** பயனர்களின் API Key எந்தச் சேவையகத்திற்கும் அனுப்பப்படாமல், உலாவியின் `sessionStorage`-இல் மட்டுமே தற்காலிகமாகச் சேமிக்கப்படும்.

### 2. English
* **Tamil Wikisource Corpus Integration:** Automatically loads structured JSON literary works from `books.json/Data`, supporting multi-chapter and multi-section navigation.
* **Adaptive Focus Layout:** Collapsible works catalog (`☰ பட்டியல்`) by default and an expandable AI workspace (`⤢ விரிவாக்கு`) for distraction-free reading and deep AI interaction.
* **Expressive Tamil Text-to-Speech (TTS):** Supports Tamil male and female voice selection with prosody adjustments for questions, exclamations, and dialogues.
* **Genre-Specific AI Literary Analysis:** Analyze works across five literary forms: Poetry (`கவிதை`), Short Story (`கதை`), Novel (`புதினம்`), Essay (`கட்டுரை`), and History (`வரலாறு`).
* **AI Creative Writing & Style Imitation:** Generate new Tamil literary works imitating the meter, rhythm, and style of the currently viewed Bharathiyar piece, or compose original pieces on new topics in Bharathiyar's style.
* **Zero-Backend Security:** User API keys (Google Gemini / Groq) remain strictly in browser `sessionStorage` and are cleared automatically when the tab is closed.

---

## 📂 கோப்புக் கட்டமைப்பு | Repository Structure

```text
Bharathiyar-AI-Reader/
├── index.html              # முதன்மை இணையச் செயலி (HTML, CSS, JavaScript)
├── README.md               # திட்ட ஆவணம் (தமிழ் & ஆங்கிலம்)
└── books.json/
    └── Data/               # தமிழ் விக்கிமூலத்திலிருந்து பெறப்பட்ட JSON படைப்புகள்
        ├── 001_*.json
        ├── 002_*.json
        └── ...
