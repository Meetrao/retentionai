# RetentionAI – Enterprise AI‑Powered Workforce Retention Platform

**Live demo:** [retentionai-tan.vercel.app](https://retentionai-tan.vercel.app) (the API is at [retentionai-api.vercel.app](https://retentionai-api.vercel.app/docs); the first load after it has been idle takes a few seconds)

---

## 🎯 What is RetentionAI?
RetentionAI is an **enterprise‑grade SaaS** that predicts, diagnoses, and mitigates employee turnover before it happens. Using a soft‑voting ensemble of machine‑learning models trained on real HR data, it delivers:
- Real‑time attrition risk scores for every employee.
- Explainable primary risk drivers (compensation, burnout, promotion lag, etc.).
- **What‑if levers on every employee profile** that let managers apply changes (salary bump, overtime cap, remote days, bonuses, fast‑track promotion) and instantly see the predicted risk reduction and financial ROI.
- A **prescriptive playbook** and **intervention tracker** for governance and budgeting.

> 📘 **Comprehensive Presentation & Architecture Guide:** Check out the complete [RetentionAI Master Guide](docs/RETENTION_AI_MASTER_GUIDE.md) for end-to-end system architecture, tab-by-tab walkthrough, 3-minute live pitch script, judge defense Q&A, and mathematically reconciled ROI formulas.

---

## 🏗️ Architecture Overview
```
┌─────────────────────────────────────────────┐
│   Frontend – React 19 + Vite (http://127.0.0.1:5173) │
│   • UI, charts, RBAC, simulator            │
└───────────────────────▲─────────────────────┘
                        │  REST API (JSON)
┌───────────────────────▼─────────────────────┐
│   Backend – FastAPI (http://127.0.0.1:8000) │
│   • In‑memory cached predictions            │
│   • KPI aggregation, department breakdown   │
│   • Simulation endpoint                    │
└───────────────────────▲─────────────────────┘
                        │  joblib models
┌───────────────────────▼─────────────────────┐
│   ML Engine – Scikit‑Learn Ensemble          │
│   • Soft‑Voting of 5 base learners           │
│   • Feature engineering (burnout index, …)   │
└─────────────────────────────────────────────┘
```

- **Frontend** uses vanilla CSS with CSS‑variables for dark/light themes, Lucide icons, and a responsive glass‑morphism layout.
- **Backend** is a single FastAPI process that loads the model and pre-processes the dataset once at start-up, so a What-If simulation call takes about 18 ms (median over 200 local HTTP calls on a Mac laptop; 99% under 22 ms, the first call is slower).
- **ML Engine** is a soft‑voting ensemble of **Logistic Regression, Hist Gradient Boosting, MLP, Random Forest, Extra Trees** (weights 3‑2‑2‑1‑1).

---

## ⚙️ Key Features
| Feature | Description |
|---|---|
| **Overview** | Headline (people likely to leave, cost at stake), average risk, return on saved plans, risk by department, a clickable 9‑box of performance against risk |
| **People** | Searchable, filterable list beside each person's profile: why the model flags them, key facts, 1‑on‑1 talking points, scheduling, Ask Copilot |
| **Talent matrix** | The full 9‑box of performance against predicted risk: nine named groups with headcount, average risk, cost at stake and a recommended approach; filter by department; pick a box to list who is in it |
| **Departments** | One card per department: average risk, pay against market, overtime, satisfaction, cost at stake, the main reasons, the riskiest roles and who to talk to first, plus a side‑by‑side table |
| **What‑if simulator** | Pick anyone, move the levers and watch the model re‑score them; save the result as a plan |
| **Retention plans** | Levers on the profile (pay rise, overtime cap, remote days, bonus, promotion) re‑score the person with the model; save the plan and it appears under Plans with its return, next to the playbook |
| **Model** | Accuracy, ROC‑AUC, precision, recall, feature importances and held‑out results in plain words |
| **Role views** | Three roles (HR Executive, Team Lead, Data Analyst) with their own sections; Team Leads propose plans instead of approving them |
| **Responsive UI** | Tested from 320 px phones to 2560 px screens; the section tabs fold into a menu below 1240 px; smooth scrolling (off when the OS asks for reduced motion) |

---

## 📦 Installation & Quick Start
### Prerequisites
- **Python 3.13** (the saved model needs scikit-learn 1.9.0, which has no build for Python 3.15)
- **Node 20+**
- **macOS / Linux** (the provided scripts work on both)

### 1️⃣ Clone the repo
```bash
git clone https://github.com/Meetrao/retentionai.git
cd retentionai
```
### 2️⃣ Backend (FastAPI)
```bash
# Create a virtual environment
python -m venv venv
source venv/bin/activate   # macOS / Linux
# Install dependencies
pip install -r backend/requirements.txt
# Start the API (will load the pre‑trained model automatically)
uvicorn backend/main:app --host 127.0.0.1 --port 8000 --reload
```
API docs are available at `http://127.0.0.1:8000/docs`.

### 3️⃣ Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev   # runs on http://127.0.0.1:5173
```
The UI automatically talks to the backend running on port 8000.

### 4️⃣ One‑click script (macOS / Linux)
```bash
./run.sh   # launches both services in separate terminals
```
---

## 🔌 API Reference (FastAPI)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET /api/health` | Health check – returns service status |
| `GET /api/kpis` | Dashboard aggregated KPIs |
| `GET /api/departments` | Department‑wise risk & headcount |
| `GET /api/employees` | Full employee directory (filters: department, riskTier, search) |
| `GET /api/model/metrics` | Model performance report (accuracy, ROC‑AUC, confusion matrix) |
| `POST /api/predict/simulate` | Real‑time simulation – body: `employee_id`, `salary_delta_pct`, `overtime_hours`, `remote_days`, `promotion_fast_track`, `bonus_inr` |

All endpoints return JSON and are CORS‑enabled for the React frontend.
---

## 📊 Machine‑Learning Details
- **Dataset**: IBM HR Analytics (1,470 records, 35 raw features) – stored in `backend/HR_Analytics.csv`.
- **Feature Engineering**: Burnout_Risk_Index, Tenure_Promotion_Lag, Income_Per_Exp_Year, Overall_Satisfaction, plus one‑hot encoding of categorical columns.
- **Models**:
  ```python
  from sklearn.ensemble import VotingClassifier
  voting_ensemble = VotingClassifier(
      estimators=[('lr', lr), ('rf', rf), ('hgb', hgb), ('et', et), ('mlp', mlp)],
      voting='soft',
      weights=[3, 1, 2, 1, 2]
  )
  ```
  - **Logistic Regression** (weight 3) – calibrated probabilities, strong baseline.
  - **Hist Gradient Boosting** (weight 2) – captures non‑linear interactions.
  - **MLP (Neural Net)** (weight 2) – learns complex feature combinations.
  - **Random Forest** (weight 1) – bagged decision trees for robustness.
  - **Extra Trees** (weight 1) – adds diversity via extra randomisation.
- **Evaluation**: Soft‑Voting ensemble achieves **86.05 % accuracy** and **0.811 ROC‑AUC** (best trade‑off between recall & precision).

---

## 🎨 UI / UX Highlights
- **People-first layout**: sections in a top bar (Overview, People, Talent matrix, Departments, Simulator, Plans, Model), depending on the role. The People workspace keeps the list beside the selected profile, so finding someone, understanding why they might leave and testing a plan happen on one screen.
- **Calm, Stripe-like styling**: white surfaces with thin borders, a deep navy headline band, ultramarine for bars, buttons and active states, and red only for critical risk. Geist is the only typeface. Light and dark themes come from CSS tokens.
- **Responsive design**: below 1240 px the tabs fold into a section menu; on phones the People list and profile become two screens with a back button, and the talent matrix shows counts only, with the details underneath.
- **Shareable URLs**: every view has its own hash route (for example `#/people/EMP-1939`), so the back button and links work.
- **Persisted state**: theme and role are stored in `localStorage`, and the URL keeps the current view, so refreshing the page keeps it.

---

## 🤝 Contributing
1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/your-feature`).
3. Make your changes and ensure the test suite passes (`npm test` for frontend, `pytest` for backend).
4. Open a Pull Request with a clear description of the change.

> **Note**: All image assets in the HR Administrator section have been replaced by Unicode emojis / SVG icons as per project requirements.

---

## 📄 License
This project is licensed under the **MIT License** – see `LICENSE` for details.

---

## 📞 Contact & Acknowledgements
- **Repository**: <https://github.com/Meetrao/retentionai>
- **Demo**: Run the app locally and visit `http://127.0.0.1:5173`.

---

