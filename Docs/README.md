# 💼 FinPulse: Intelligent Personal Finance & Budget Tracker

🚧 **Status:** In active development

An advanced, privacy-first personal finance platform featuring client-side machine learning for automated transaction classification, behavioral clustering, and actionable budget optimization.

---

## 📌 Synopsis

**FinPulse** bridges the gap between basic tracking and intelligent financial coaching. Moving beyond standard static dashboards, the platform integrates lightweight, practical machine learning models that directly serve the user's journey — automating categorization, clustering spending habits for personalized recommendations, and generating data-driven budget reallocation strategies to help users hit their savings targets faster.

Designed with a heavy emphasis on **Accessibility (A11Y)**, **Human-Centered Design**, and **User Privacy**, FinPulse offers a production-grade experience with deep interactive analytics.

> **GitHub repo description (short version):**
> Privacy-first personal finance tracker with client-side ML for auto-categorization, spending insights, and budget optimization.

---

## 🧠 Machine Learning for Smarter Financial Decisions

Unlike generic features bolted onto typical apps, FinPulse integrates practical ML layers built to enhance everyday usability:

1. **🏷️ Auto-Categorization (Text Classification)**
   * Powered by a lightweight classifier trained on transaction descriptions (e.g., mapping `"SWIGGY BANGALORE"` to `Food & Dining`).
   * Runs entirely client-side for zero-data-leakage privacy.

2. **👥 Spending Pattern Clustering & Suggestions**
   * Clusters user behavioral data (category ratios, frequency, seasonality) to generate concrete, peer-benchmarked insights (e.g., *"Profiles with similar structures typically optimize 15% more on recurring subscriptions."*).

3. **🎯 Automated Budget Reallocation (Optimization)**
   * Bridges directly into the interactive *"What-If" Modeler*. Historical spend and stated goals are analyzed to recommend exact budget redistributions across categories to achieve savings milestones faster.

4. **🔔 Actionable Anomaly Nudges**
   * Detects unusual transaction spikes in real time and delivers contextual nudges (*"This category is 40% above your historical average — review budget?"*) rather than passive charts.

---

## ✨ Core Features

* **📊 Interactive Analytics Dashboard:** Real-time visual breakdown of cash flow, category distributions, and health meters powered by responsive charts.
* **🔍 Advanced Transaction Ledger:** Fully searchable, filterable history with inline management and automated classification tags.
* **🎯 Goal & Savings Tracker:** Visual progress bars and milestone indicators for custom savings objectives.
* **💡 Interactive "What-If" & ML Modeler:** Simulate custom spending reductions or apply automated ML-driven budget reallocation suggestions.
* **♿ Accessibility First (A11Y):** WCAG-compliant contrast ratios, full keyboard navigation, and pattern-filled data visualizations for color-blind accessibility.
* **🔒 Privacy-First Architecture:** Core classification and analytics run completely client-side — no financial data leaves the browser by default.

---

## 🛠️ Tech Stack

* **Frontend:** React (Vite), Tailwind CSS, Recharts, Zustand, Lucide React
* **Persistence:** Browser `localStorage`, synced on every state change
* **Machine Learning:** TensorFlow.js models running in-browser via WebAssembly/ONNX (client-side by default)
* **Optional Backend:** Python (FastAPI, Scikit-learn, Pandas) — only needed if you outgrow client-side inference or want heavier model training

> **Why Vite over Next.js:** FinPulse has no server-rendering or API-route requirement in its default (client-side ML) configuration, so Vite keeps the build simpler and faster. If you enable the optional FastAPI backend, Next.js becomes a reasonable alternative for co-locating API routes — but Vite + React is the default and recommended path.

---

## 🚀 Getting Started

### Prerequisites

* Node.js (v18+) and npm or yarn
* *(Optional backend)* Python 3.10+ and pip

### Installation & Setup

```bash
# Clone the repository
git clone https://github.com/<your-username>/finpulse.git
cd finpulse

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at `http://localhost:5173`.

### (Optional) Backend Setup

Only needed if you enable Option B (server-side ML inference):

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

---
