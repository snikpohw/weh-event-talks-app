# 🚀 BigQuery Release Notes Hub & Tweet Digest

A modern, full-stack web application that fetches, parses, categorizes, and formats official Google Cloud BigQuery release notes into an interactive dashboard. Built with **Python Flask** and **Vanilla JS**, it enables users to search updates, filter by categories, copy summaries, export data to CSV, and publish single or multi-note digests directly to **X / Twitter**.

---

## ✨ Features

- 🔄 **Automated RSS Feed Ingestion:** Automatically fetches release notes from official Google Cloud RSS feeds with fallback redundancy.
- 🏷️ **Intelligent Parsing & Stage Detection:** Uses `BeautifulSoup` to break down raw feed HTML into sub-sections by `<h3>` categories and tag release stages (`GA`, `Preview`, `Experimental`, `Deprecated`).
- 🔍 **Real-Time Search & Category Filters:** Instantly filter release notes by keyword search or interactive category pills (*SQL*, *Functions*, *Data Transfer*, etc.).
- 🐦 **Tweet Generator (Single & Batch Digest):**
  - **Single Tweet:** Quick-share formatted summaries for individual updates.
  - **Batch Digest:** Multi-select checkboxes to compose multi-note summary threads.
  - **Live Character Counter:** Validates tweet length against X's 280-character limit with instant hashtag shortcuts and direct Twitter intent sharing.
- 📋 **Copy to Clipboard:** Copy individual release note summaries with link references in one click.
- 📥 **Export to CSV:** Export currently filtered release notes into a downloadable CSV file.
- 🎨 **Modern Glassmorphism UI:** Built with custom dark mode CSS, dynamic skeleton loaders, stats counters, and toast notifications.

---

## 🛠️ Technology Stack

- **Backend:** Python 3, Flask, BeautifulSoup4, ElementTree, Requests
- **Frontend:** HTML5, Modern CSS3 (Vanilla Design System), JavaScript (ES6+ Async/Await)
- **Data Source:** Google Cloud BigQuery Release Notes RSS Feed

---

## 📐 Architecture & Flow

```
+-----------------------------------------------------------------------+
|                              CLIENT SIDE                              |
|   HTML5 (index.html)  |  CSS3 (style.css)  |  Vanilla JS (app.js)     |
|   - Search & Filters  - Glassmorphism UI   - CSV Export & Clipboard   |
|   - Modal Composer    - Badge Styling      - State & Selection        |
+-----------------------------------------------------------------------+
                                  |
                                  | HTTP GET /api/release-notes
                                  v
+-----------------------------------------------------------------------+
|                              SERVER SIDE                              |
|                         Flask Backend (app.py)                        |
|   - Route Handlers (/ and /api/release-notes)                         |
|   - Feed Fetcher with Fallback Redundancy                             |
|   - HTML Decomposition & Metadata Parser                              |
+-----------------------------------------------------------------------+
                                  |
                                  | HTTP GET RSS Feed
                                  v
+-----------------------------------------------------------------------+
|                       EXTERNAL DATA SOURCE                            |
|             Google Cloud BigQuery Release Notes RSS Feed               |
+-----------------------------------------------------------------------+
```

---

## 📁 Project Structure

```
bq-releases-notes/
├── app.py                  # Flask application & RSS parsing engine
├── requirements.txt        # Python dependencies
├── README.md               # Project documentation
├── static/
│   ├── css/
│   │   └── style.css       # Glassmorphism dark mode CSS design system
│   └── js/
│       └── app.js          # Client-side state, search, export & modal controller
└── templates/
    └── index.html          # Main dashboard HTML view
```

---

## 🚀 Getting Started

### Prerequisites

- Python 3.9+
- `pip` (Python package manager)

### Installation

1. **Clone or navigate to the repository:**
   ```bash
   cd C:\Users\hopki\agy-cli-projects\bq-releases-notes
   ```

2. **Set up a virtual environment:**
   ```bash
   python -m venv .venv
   ```

3. **Activate the virtual environment:**
   - **Windows (PowerShell):**
     ```powershell
     .\.venv\Scripts\Activate.ps1
     ```
   - **Linux / macOS:**
     ```bash
     source .venv/bin/activate
     ```

4. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

### Running the Application

Start the Flask development server:

```bash
python app.py
```

Open your browser and navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 🔌 API Documentation

### `GET /`
Renders the main single-page web dashboard (`index.html`).

### `GET /api/release-notes`
Fetches and parses the latest BigQuery RSS feed.

**Sample Response (`200 OK`):**
```json
{
  "status": "success",
  "updated_at": "2026-08-01T00:00:00Z",
  "total_count": 14,
  "categories": ["Data Transfer", "Functions", "General", "SQL"],
  "notes": [
    {
      "id": "bq-note-1",
      "date": "August 1, 2026",
      "iso_date": "2026-08-01T00:00:00Z",
      "category": "SQL",
      "stage": "Preview",
      "content_html": "<p>BigQuery now supports new window functions...</p>",
      "content_text": "BigQuery now supports new window functions...",
      "link": "https://cloud.google.com/bigquery/docs/release-notes"
    }
  ]
}
```

---

## 📄 License & Credits

- Release notes data powered by [Google Cloud BigQuery Documentation](https://cloud.google.com/bigquery/docs/release-notes).
- Distributed under the MIT License.
