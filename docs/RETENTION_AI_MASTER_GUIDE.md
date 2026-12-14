# RetentionAI: Master Architectural Blueprint, Navigation Guide & Judge Presentation Manual

---

## Executive Summary & The "Why" Behind RetentionAI

### What Problem Are We Solving?
Employee attrition is one of the single largest hidden expenses in modern enterprises:
* **The Financial Cost:** Replacing a skilled knowledge worker costs **1.5× to 2.0× their annual salary** when factoring in recruiting fees, onboarding lag, sign-on bonuses, and lost institutional productivity. In our 1,470-person dataset, the 16.1% who left (237 people) represent about **₹82 Crores** in replacement cost at the app's 1.5× CTC benchmark, and the model's current risk scores put **₹34.89 Crores** at risk.
* **The Operational Blindspot:** Traditional HR relies on *Exit Interviews*—meaning leaders only find out why someone was unhappy *after* they have already resigned. By then, it is too late.
* **The RetentionAI Solution:** RetentionAI transforms workforce management from **reactive damage control** into **proactive, machine-learning-driven retention**. It predicts flight probability *months in advance*, identifies the exact root-cause drivers (e.g., pay disparity, promotion stagnation, burnout), and gives leadership an interactive simulator to test interventions with quantifiable return on investment (ROI).

```mermaid
graph TD
    A["Raw Workforce Data (1,470 Employees)"] --> B["Feature Engineering Engine"]
    B --> C["5-Model Soft-Voting ML Ensemble"]
    C --> D["FastAPI REST Backend (In-Memory Inference)"]
    D --> E["Enterprise React 19 Dashboard"]
    E --> F["1. Executive KPI Heatmaps"]
    E --> G["2. 9-Box Talent Flight Matrix"]
    E --> H["3. What-If ROI Simulator"]
    E --> I["4. AI Copilot & 1-on-1 Blueprints"]
```

---

## 1. System Architecture & Tech Stack (For Beginners)

The system is organized into three decoupled layers: **Machine Learning Core**, **FastAPI Backend**, and **React 19 Frontend**.

```mermaid
flowchart LR
    subgraph Frontend ["Frontend (Port 5173)"]
        UI["React 19 + Vite"]
        CSS["Custom Enterprise Design System"]
        Icons["Lucide Icons + Recharts"]
        Storage["LocalStorage (Theme, Role, State)"]
    end

    subgraph Backend ["Backend (Port 8000)"]
        API["FastAPI REST Server"]
        Engine["Scoring Engine & Caching"]
        DB["In-Memory Data (loaded from CSV)"]
        Copilot["Natural Language AI Copilot"]
    end

    subgraph MLEngine ["Machine Learning Engine"]
        Dataset["IBM HR Analytics (1,470 Records)"]
        FE["Domain Feature Engineering"]
        Pipeline["Preprocessors & Scalers"]
        Ensemble["Soft-Voting Classifier (5 Estimators)"]
    end

    Frontend <-->|REST JSON & CORS| Backend
    Backend <-->|joblib Inference| MLEngine
```

### Technology Breakdown

| Component | Technology | Why We Chose It |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 19 + Vite** | Instant Hot Module Replacement (HMR), lightning-fast component rendering, and seamless state reactivity. |
| **Styling & Aesthetics** | **Vanilla CSS & Tokens** | High-performance CSS custom properties (variables) for instant light/dark theme switching (light by default), a flat design with one blue accent and colour reserved for risk tiers, and responsive grid layouts without Tailwind overhead. |
| **Icons & Visuals** | **Lucide React + Recharts** | Modern SVG iconography with dynamic, animated charting (Bar, Area, and Distribution graphs). |
| **Backend API** | **FastAPI (Python 3.13)** | Asynchronous, Pythonic REST API with automatic Swagger OpenAPI documentation, type validation via Pydantic, and model-backed simulations in tens of milliseconds. |
| **Data Engine & ML** | **Scikit-Learn, Pandas, NumPy** | Industry gold standard for tabular classification pipelines, feature transformations, and ensemble voting models. |
| **Data Storage** | **In-memory (Pandas)** | The API loads `HR_Analytics.csv` at startup and keeps scores and the interventions log in memory. There is no database and no encryption in the running app, and the log resets when the backend restarts. |

---

## 2. Machine Learning Deep-Dive (How the AI Predicts Attrition)

### 2.1 The Training Dataset
RetentionAI is trained on the benchmark **IBM HR Analytics Workforce Dataset**, consisting of **1,470 employee records** across 35 attributes (demographics, job roles, satisfaction surveys, compensation, overtime, and tenure).

### 2.2 Feature Engineering (The Secret Sauce)
Raw data alone does not capture human dynamics. RetentionAI computes domain-specific engineered features before training:
1. **`Burnout_Risk_Index`**:
   $$\text{Burnout Index} = \text{OverTime (Binary: 0 or 1)} \times (5.0 - \text{WorkLifeBalance (1 to 4)})$$
   *Why it matters:* An employee working overtime with low work-life balance receives a score of up to 4.0, representing severe exhaustion velocity.
2. **`Tenure_Promotion_Lag`**:
   $$\text{Promotion Lag} = \frac{\text{YearsSinceLastPromotion}}{\text{YearsAtCompany} + 1.0}$$
   *Why it matters:* Captures career stagnation. Employees stuck in the same title for years despite long tenure are prime targets for competitor headhunters.
3. **`Income_Per_Exp_Year`**:
   $$\text{Income Efficiency} = \frac{\text{MonthlyIncome}}{\text{TotalWorkingYears} + 1.0}$$
   *Why it matters:* Detects market wage disparity. Veteran contributors whose pay has lagged behind their seniority carry strong flight dissatisfaction.
4. **`Overall_Satisfaction`**:
   $$\text{Satisfaction Composite} = \frac{\text{JobSatisfaction} + \text{EnvironmentSatisfaction} + \text{RelationshipSatisfaction}}{3}$$

### 2.3 The Champion Soft-Voting Ensemble
Instead of betting on a single algorithm, RetentionAI deploys a **Soft-Voting Ensemble** combining 5 diverse model families:

```mermaid
graph TD
    Input["Preprocessed Employee Features (55 Features after One-Hot Encoding)"] --> M1["Logistic Regression (Weight: 3)<br/>Calibrated Log-Odds Baseline"]
    Input --> M2["HistGradientBoosting (Weight: 2)<br/>Non-Linear Tree Interactions"]
    Input --> M3["Multi-Layer Perceptron (Weight: 2)<br/>Deep Feature Interdependencies"]
    Input --> M4["Random Forest (Weight: 1)<br/>Bagged Decision Trees"]
    Input --> M5["Extra Trees Classifier (Weight: 1)<br/>Stochastic Variance Reduction"]
    
    M1 --> Vote["Weighted Soft-Voting Aggregator<br/>P(Attrition) = (3*P1 + 2*P2 + 2*P3 + 1*P4 + 1*P5) / 9"]
    M2 --> Vote
    M3 --> Vote
    M4 --> Vote
    M5 --> Vote

    Vote --> Output["Predicted Flight Probability (0% to 100%)<br/>Risk Tier: Critical (≥75%) | High (60-74%) | Medium (35-59%) | Low (<35%)"]
```

### 2.4 Model Performance Metrics
* **Accuracy:** **86.05%** on the 294-employee held-out test set (Outperforms baseline single-tree models)
* **ROC-AUC Score:** **0.811** (Strong separation between retained employees and flight risks)
* **Precision / Recall:** **57.5% / 48.9%**: of the employees it flags, 57.5% actually left; it catches about half of all leavers.
* **Inference Speed:** about **18 milliseconds** per What-If simulation call (median over 200 local HTTP calls on a Mac laptop, 99% under 22 ms, first call slower; the ensemble re-scores the employee before and after the levers)
* **Average predicted flight probability:** **27.9%**, above the dataset's historical **16.1%** attrition. Several base models are trained with balanced class weights, which pushes predicted probabilities above the real base rate; read it as a relative risk signal, not a forecast of next year's attrition.

---

## 3. End-to-End Navigation & Feature Guide

RetentionAI features 8 tabs and 3 user roles accessible from the left-hand sidebar navigation:

```
┌────────────────────────────────────────────────────────────────────────┐
│                              TOP BAR                                   │
│  [Role Switcher: HR Executive | Team Lead | Data Scientist]            │
│  [Theme Toggle: Dark/Light]  [Risk Anomaly Notifications]  [Live Pill] │
├───────────────┬────────────────────────────────────────────────────────┤
│    SIDEBAR    │                      MAIN VIEW                         │
│               │                                                        │
│ • Dashboard   │  Active Tab Content:                                   │
│ • Directory   │  (KPIs, 9-Box Grid, Interactive Roster, Simulator,    │
│ • Departments │   Playbook, Audit Tracker, ML Benchmarks)              │
│ • 9-Box Matrix│                                                        │
│ • Simulator   │                                                        │
│ • Playbook    │                                                        │
│ • Interventions                                                        │
│ • ML Engine   │                                                        │
│               │                                                        │
│ [AI Copilot]  │  [Floating AI Chat: Click anytime for 1-on-1 Advice]   │
└───────────────┴────────────────────────────────────────────────────────┘
```

---

### Tab 1: Executive Dashboard (`#/dashboard`)
* **Purpose:** High-level strategic command center for C-suite and VP of People.
* **What You See:**
  1. **5 Executive Metric Cards:**
     * *Total Workforce:* 1,470 personnel.
     * *Predicted Attrition Rate:* Average model flight probability (27.9%; historical attrition in the dataset is 16.1%). The badge beside it shows how much logged retention plans have lowered that average since the backend started (−0.05 points from the 2 seeded plans). The dataset has no history, so there is no month-over-month figure.
     * *High Flight Risk Headcount:* High and Critical tier employees (164 staff, 81 of them Critical).
     * *Cost at Risk:* Risk-weighted replacement cost for those 164 employees (₹34.89 Crores).
     * *Retention ROI Multiplier:* Model-predicted replacement cost avoided across every logged intervention, divided by what those packages cost (5.5× from the 2 sample packages; ₹23.1 Lakhs protected). It updates each time a plan is committed.
  2. **Attrition Risk Distribution Curve:** Visual histogram showing how employees group across risk brackets.
  3. **Department Risk Heatmap:** Interactive bar chart comparing Sales, R&D, and HR attrition rates.
  4. **Immediate Flight Risk Table:** Quick-look table of top vulnerable stars with quick action buttons.

---

### Tab 2: Employee Explorer Directory (`#/directory`)
* **Purpose:** Granular inspection of all 1,470 employee files.
* **Interactive Controls:**
  * **Search Bar:** Real-time search across Name, Employee ID, or Job Role.
  * **Department Dropdown Filter:** Filter by Sales, R&D, or HR.
  * **Risk Tier Filter:** Filter by Critical, High, Medium, or Low risk.
  * **Pagination:** Seamless pagination (10, 25, 50 rows per page) with page jump controls.
  * **Export Risk Dossier (CSV):** Generates and downloads a clean, full-workforce audit report in CSV format.
* **360° Diagnostic Dossier Modal:** Clicking any employee opens their comprehensive personnel file showing satisfaction radar scores, compensation market ratio, promotion tenure, and primary flight drivers.

---

### Tab 3: Department Radar & Capacity (`#/departments`)
* **Purpose:** Departmental health diagnostics, headcount capacity, and local employee search.
* **Features:**
  * **Department Metric Cards:** Shows Total Headcount, High-Risk Members, Average Base CTC, and Predicted Attrition Velocity for Sales, R&D, and HR.
  * **Direct Department Search Box:**
    * Each department card has its **own independent search bar**.
    * Type an employee ID (e.g., `EMP-1939`) or partial name (`Swati`, `Rao`). Names repeat across the 1,470 records, so use the ID to find one specific person.
    * Instantly reveals matching personnel with avatar, title, and color-coded risk badge.
    * Click a result to open the 360° Dossier (which has the *Ask AI Copilot* button), or use the sliders icon to load them into the Simulator.
  * **Smart Default Preview:** When the search bar is empty, it displays the department's top 3 flight risks.

---

### Tab 4: Talent 9-Box Flight Matrix (`#/matrix`)
* **Purpose:** The crown jewel of strategic HR. Cross-classifies workforce performance against flight risk.
* **How It Works:**
  * **Y-Axis (Performance):** High Performance (Exceeds), Core Performance (Meets), Developing (Growth).
  * **X-Axis (Flight Risk):** Low Risk (<35%), Medium Risk (35–59%), Critical Risk (≥60%).
* **Interactive Elements:**
  * **Top KPI Banner:** Shows Stars at Urgent Risk (103 staff) and Total Financial Exposure (₹34.89 Cr).
  * **Department Filter Pills:** Scope the matrix across All, Sales, R&D, or HR with dynamic employee counts.
  * **Interactive Quadrants:** Click *any* quadrant card (e.g., *"Critical Stars at Risk"* or *"Star Anchors"*) to select it.
  * **In-Page Active Cohort Table:**
    * Directly beneath the matrix, the selected quadrant's roster table updates automatically.
    * Features sorting by Name, Role, Risk Score, Base CTC, Monthly Overtime, and Promotion Stagnation.
    * Real-time search, risk-tier dropdown, and CSV Export button.
    * Full pagination to handle large cohorts smoothly (e.g., 742 Star Anchors).
  * **Focus Modal:** Click *"Inspect Cohort →"* on any card to view the cohort in a focused full-screen overlay.

---

### Tab 5: What-If Retention Simulator (`#/simulator`)
* **Purpose:** Allows HR business partners and managers to simulate policy changes on specific at-risk talent and see predicted results *before spending a single rupee*.
* **Interactive Controls:**
  1. **Employee Selector:** Choose any employee from the dropdown (pre-loaded with top flight risks).
  2. **Retention Levers (Sliders):**
     * *Base Salary Calibration:* Adjust from +0% up to +30%.
     * *Monthly Overtime Cap:* Adjust workload from 0 to 45 hours/month.
     * *Remote / Hybrid Days:* Adjust from 1 to 5 days/week.
     * *Quarterly Retention Bonus:* Test spot bonuses from ₹0 to ₹10,00,000.
     * *Fast-Track Promotion:* Toggle immediate leveling acceleration.
  3. **Live Model Re-Scoring:**
     * **How it works:** Each lever edits the employee's actual model inputs, and the champion ensemble re-scores them. Salary % and bonus raise `MonthlyIncome`; overtime above 20 hrs/month sets `OverTime = Yes`; fast-track promotion resets `YearsSinceLastPromotion` to 0. The dataset has no remote-work column, so remote days shorten `DistanceFromHome` in proportion to office days. That one is a modelling assumption, not something the model learned.
     * **Risk Score Impact:** Watch the flight probability change (e.g., EMP-1939 Swati Rao, 80% Critical down to 38% Medium).
     * **Financial ROI Multiplier:** Computes both Risk-Adjusted Expected Savings and Realized Avoidance against intervention cost. For Swati Rao (₹11.67L CTC, ₹17.51L replacement exposure), a +10% raise plus a 12-hour overtime cap cuts risk by 42 points, producing ₹7.35 Lakhs in risk-adjusted expected savings against a ₹1.17 Lakhs package = **6.3× Risk-Adjusted ROI**; if 100% turnover is prevented, realized avoidance yields **15.0× Gross Payoff / 1,400% Net ROI**.
  4. **Commit Button:** Clicking *"Commit Retention Plan to Tracker"* logs the intervention into the audit tracker. The log is held in server memory, so it resets when the backend restarts.

---

### Tab 6: Retention Playbook (`#/playbook`)
* **Purpose:** A structured enterprise catalog of proven, repeatable HR intervention blueprints.
* **Categories:**
  * *Compensation & Parity:* Off-cycle merit corrections, milestone equity vests, retention bonuses.
  * *Burnout & Workload:* Overtime guardrails, workload rebalancing, mandatory recovery days.
  * *Career Velocity:* Title progression roadmaps, executive sponsorship, leadership mentorship.
* **Metrics Provided:** Expected risk reduction percentage, cost tier, and timeline to impact.

---

### Tab 7: Interventions Tracker (`#/interventions`)
* **Purpose:** Operational governance and budget tracking.
* **Features:**
  * Displays every retention plan committed by leadership.
  * Audit columns: Employee Name, Department, Action Taken, Committed Budget (INR), Risk Delta (Before vs. After), and Approval Status.
  * Top KPI Summary: Cumulative Budget Committed, Retained Personnel, and Net Replacement Capital Saved.

---

### Tab 8: ML Model Governance & Engine (`#/models`)
* **Purpose:** Transparency, explainability, and regulatory compliance for data science stakeholders.
* **Features:**
  * **Model Architecture Card:** Shows the active Champion Soft-Voting ensemble components.
  * **Confusion Matrix:** Displays True Positives, False Positives, True Negatives, and False Negatives.
  * **Top Feature Importances:** Bar chart ranking the most predictive factors from the Random Forest (top 5: Monthly Income, Age, Total Working Years, Income per Experience Year, Daily Rate).
  * **Classification Threshold Slider:** Interactively test how shifting the risk threshold from 0.30 to 0.70 affects Precision vs. Recall trade-offs.
  * **Trigger Re-Training Simulation:** Tests hot-reloading weights on updated data.

---

### Global Feature: Intelligent AI Retention Copilot
* **Access:** Click the purple floating bot icon in the bottom-right corner or click the *"Copilot"* button next to any employee.
* **Capabilities:**
  * Natural language querying across the entire dataset.
  * Example prompts: *"Who is at risk due to overtime and burnout?"* or *"What levers have the biggest retention ROI?"*. Lever effects in these answers (e.g., an overtime cap lowering average risk by 32.7 points for the 108 at-risk employees working overtime) are measured live with the champion model.
  * For one specific employee, open their dossier and click **Ask AI Copilot**, or type their ID (e.g., *"Draft a 1-on-1 retention plan for EMP-1939"*). Avoid typing a name: names repeat across the dataset, and the copilot picks the first match.
  * Generates a **3-Phase Manager Talking Points Guide**:
    * *Phase 1: Rapport & Pulse Check* (Warm-up questions).
    * *Phase 2: Root-Cause Diagnostics* (Validating ML-flagged drivers).
    * *Phase 3: Collaborative Commitments* (Agreed salary/overtime adjustments).

---

## 4. Role-Based Access Control (RBAC) Walkthrough

RetentionAI includes a top-bar **Persona Switcher** that adapts the application interface based on corporate governance roles.

> **Note:** the roles only change what the React UI shows. There is no login, and the API has no authentication and allows requests from any origin (CORS `*`), so anyone who can reach port 8000 can call every endpoint. Treat this as a demo of role-based views, not as access control.

```mermaid
graph TD
    User["Corporate User"] --> Switcher["Top Bar Persona Switcher"]
    Switcher --> R1["HR Executive (CHRO / VP People)"]
    Switcher --> R2["Team Lead (Engineering / Sales Manager)"]
    Switcher --> R3["Data Scientist (ML Engineer / People Analytics)"]

    R1 --> P1["Allowed Tabs:<br/>• Dashboard<br/>• Directory<br/>• Departments<br/>• 9-Box Matrix<br/>• What-If Simulator<br/>• Playbook<br/>• Interventions"]
    R2 --> P2["Allowed Tabs:<br/>• Directory (Scoped to Team)<br/>• 9-Box Matrix<br/>• What-If Simulator<br/>• Interventions"]
    R3 --> P3["Allowed Tabs:<br/>• ML Models & Governance<br/>• Directory<br/>• 9-Box Matrix<br/>• Simulator"]
```

---

## 5. Hackathon & Judge Pitch Guide

When presenting RetentionAI to judges, follow this battle-tested, high-impact structure:

### 5.1 The 60-Second Elevator Pitch
> *"Judges, employee turnover is a multi-crore crisis that most companies only diagnose during exit interviews—after the talent has already left. **RetentionAI** is an enterprise-grade platform that predicts attrition before it happens. Powered by a soft-voting ensemble of 5 machine learning models trained on 1,470 employee records, our platform doesn't just score flight risk—it diagnoses why an employee is unhappy and provides managers with an interactive What-If Simulator to test salary adjustments, overtime caps, and remote days with verifiable ROI. Today, we turn HR from a cost center into a strategic value engine."*

---

### 5.2 The 3-Minute Live Demo Script (Step-by-Step)

| Step | Action on Screen | What to Say |
| :---: | :--- | :--- |
| **1** | Open **Executive Dashboard** (`#/dashboard`) | *"We start here in the Executive Dashboard. Notice our high-level health metrics: across 1,470 staff, 164 are at high or critical flight risk, representing ₹34.89 Crores in financial exposure. We can immediately see departmental risk heatmaps."* |
| **2** | Navigate to **Talent 9-Box Matrix** (`#/matrix`) | *"Next, we go to the 9-Box Talent Matrix. This cross-classifies performance against flight risk. When I click on 'Critical Stars at Risk', our in-page enterprise roster updates instantly below. We can sort by risk, search, and see prescriptive HR blueprints."* |
| **3** | Search `EMP-1939` in the **Department Radar** R&D card, click the sliders icon | *"Now, let's take action. This takes us to our What-If Simulator with Swati Rao pre-loaded. Her flight risk is 80% with ₹17.51 Lakhs in replacement exposure. Watch what happens when I calibrate her salary by +10% (₹1.17L) and cap her overtime to 12 hours: the model re-scores her at 38% (a 42-point drop). That delivers ₹7.35 Lakhs in risk-adjusted expected savings for a ₹1.17 Lakhs package—a 6.3× ROI. When I click Commit, it records into our audit tracker."* |
| **4** | Open Swati's dossier, click **Ask AI Copilot** | *"Finally, managers don't need to guess how to hold retention conversations. Our AI Copilot drafts a retention plan tailored to Swati's risk drivers."* |
| **5** | Switch role to **Data Scientist** | *"For governance, switching to Data Scientist exposes our ML Benchmarks: an 86.05% accurate ensemble, feature importances, and an interactive confusion matrix."* |

---

### 5.3 The Live Demo Explanation Workflow (How to Present to Judges on Stage)

When presenting RetentionAI in person or virtually, **do not just click through tabs randomly**. Judges judge on three criteria: **Storytelling / Problem Fit**, **Technical Execution**, and **Business Viability / ROI**. 

Follow this choreographed **4-Phase Narrative Workflow**:

```mermaid
journey
    title Judge Demo Delivery Journey (3 Minutes)
    section Phase 1: The Hook (0:00 - 0:30)
      Relatable corporate pain: 5: Presenter
      The financial leak (₹34.89 Cr at risk): 5: Presenter
    section Phase 2: Macro-to-Micro (0:30 - 1:15)
      Executive Dashboard overview: 4: Presenter, Judges
      9-Box Talent Matrix discovery: 5: Judges
      Department Search pinpointing: 5: Judges
    section Phase 3: The "Aha!" Climax (1:15 - 2:15)
      Live What-If Simulator sliders: 5: Presenter, Judges
      Real-Time ROI calculation: 5: Judges
      AI Copilot 1-on-1 talking points: 5: Judges
    section Phase 4: Credibility & Close (2:15 - 3:00)
      Switch to Data Scientist persona: 4: Judges
      ML Ensemble benchmarks & security: 5: Judges
      Strong business closing statement: 5: Presenter
```

---

#### ⏱️ Phase 1: The Hook & Business Context (0:00 – 0:30)
* **Screen State:** Stay on **Executive Dashboard (`#/dashboard`)**. Do not click anything yet.
* **Your Physical Posture:** Stand straight, make eye contact with the judges, speak with confidence.
* **What You Say:**
  > *"Judges, let me ask a simple question: How does a company usually find out that their best senior engineer is unhappy?
  > 
  > The answer is: **During the Exit Interview—after they've already accepted an offer from a competitor.**
  > 
  > Today, employee turnover costs Indian tech enterprises over **1.5× to 2× an employee's annual CTC** in lost IP, recruiting fees, and onboarding lag. Across our 1,470-person sample workforce, the model puts **₹34.89 Crores** of replacement cost at risk right now. 
  > 
  > We built **RetentionAI** to stop exit interviews and replace them with predictive, actionable retention intelligence."*

---

#### ⏱️ Phase 2: Macro-to-Micro Diagnostics (0:30 – 1:15)
* **Goal:** Guide the judges from the 30,000-foot executive view down to a specific department and individual.
* **Choreographed Actions:**
  1. **On Dashboard:** Hover over the *Cost at Risk* card (₹34.89 Cr) and point to the *Department Risk Heatmap*.
     * *Talking Point:* *"At the executive level, leadership immediately sees that while average flight risk is 25.1% in R&D, our Sales department is running at 33.5%, the highest of any division."*
  2. **Navigate to Talent 9-Box Matrix (`#/matrix`):** Click the sidebar item.
     * *Talking Point:* *"Traditional HR tools use static 9-boxes based on manager gut-feel. Ours is dynamically calculated by machine learning. In one click, we classify high performers who are quietly burning out. Notice our 'Critical Stars at Risk' card—103 top contributors needing urgent intervention."*
  3. **Scroll down to In-Page Cohort Table:** Click on the *"Critical Stars at Risk"* card. Show the table below instantly updating.
     * *Talking Point:* *"Notice how selecting any quadrant reveals the full roster below, with sortable flight risk probabilities, compensation market parity, and overtime workload."*
  4. **Hop to Department Radar (`#/departments`):**
     * *Talking Point:* *"And if a department head wants to find a specific team member, they don't sift through CSV spreadsheets. Each department has its own direct search box. Let me type 'EMP-1939' in Research & Development—and instantly, Swati Rao's risk profile appears."*

---

#### ⏱️ Phase 3: The "Aha!" Climax — Interactive Simulation & AI Copilot (1:15 – 2:15)
* **Goal:** Deliver the peak emotional and technological payoff of your pitch.
* **Choreographed Actions:**
  1. **Click the sliders icon on Swati Rao (EMP-1939):** The app transitions to the **What-If Simulator (`#/simulator`)** with Swati pre-loaded.
     * *Talking Point:* *"Swati is a Research Scientist. Her flight risk is 80% (Critical), driven by 35 hours of monthly overtime and pay at just 0.37× of our market benchmark. Her replacement cost alone is ₹17.51 Lakhs."*
  2. **Before the demo, set the starting levers** (the simulator opens at +12% salary, 15 hrs overtime, 3 remote days, promotion on, ₹1.5L bonus): **Fast-Track Promotion off**, **Bonus ₹0**, **Remote Days 1**, **Salary +0%**, **Overtime 35 hrs**.
  3. **Move the Sliders Live on Screen:**
     * Slide **Base Salary Calibration** from +0% up to **+10%**. Risk barely moves (80% → 78%).
     * Slide **Monthly Overtime Cap** down from 35 hours to **12 hours**. Risk drops to **38%**.
     * *Talking Point:* *"Watch the screen. Each time I move a slider, our champion model re-scores her actual profile. Notice something: the 10% raise alone barely changes her risk. It's the overtime cap that brings her from 80% down to 38%—a 42-point reduction. That's the insight a spreadsheet won't give you: for Swati, money isn't the fix, workload is. Look at the financial impact card: her total replacement cost is ₹17.51 Lakhs. Removing 42 points of flight probability avoids ₹7.35 Lakhs in expected turnover loss, against a ₹1.17 Lakhs package. That is a **6.3× Risk-Adjusted ROI** (or 15.0× if full attrition is prevented)."*
     * *If asked why keep the raise at all:* the model scores the overtime cap alone at 36%, slightly better than with the raise (38%). Be candid that the raise is there as a fairness correction for very low pay, not because the model predicts it reduces risk.
  4. **Click "Commit Retention Plan to Tracker":** Show the toast notification confirming the plan is logged.
     * *Talking Point:* *"When the manager commits, this plan doesn't disappear into a slide deck—it is logged into our Interventions Tracker for auditability and budgeting, and the dashboard's Retention ROI updates from it."*
  5. **Open the AI Copilot from Swati's dossier:** Open her 360° Dossier and click **Ask AI Copilot** (or type *"Draft a 1-on-1 retention plan for EMP-1939"*, but not her name, which 45 employees share).
     * *Talking Point:* *"Finally, most team leads aren't executive coaches. They don't know how to start an awkward retention conversation. Our AI Copilot drafts a retention plan tailored specifically to Swati's workload and compensation drivers."*
  6. **Reset between rehearsals:** committed plans live in server memory, and committing Swati's plan lowers her stored risk. Restart the backend before the real demo so she starts at 80% again.

---

#### ⏱️ Phase 4: Technical Governance & Strong Close (2:15 – 3:00)
* **Goal:** Prove technical depth, data privacy, and leave a memorable impression.
* **Choreographed Actions:**
  1. **Flip Top-Bar Persona Switcher to "Data Scientist":** The sidebar automatically updates to show the **ML Engine (`#/models`)** tab.
     * *Talking Point:* *"For data science and compliance stakeholders, we don't treat ML as a black box. Our champion model is a calibrated Soft-Voting Ensemble combining Logistic Regression, HistGradientBoosting, and Neural Networks, achieving an 86.05% test accuracy and a 0.811 ROC-AUC score."*
  2. **Be Straight About Data Protection:**
     * *Talking Point:* *"This prototype runs entirely on one machine on the public IBM dataset, so no real employee data leaves the laptop. The role switcher shows how views would differ per role; for production, the roadmap is server-side login and role checks on every API call, encrypted storage for compensation and contact fields, and a restricted CORS policy."*
  3. **The Final Closing Line:**
     * *Look directly at the judges:*
     > *"Judges, RetentionAI turns HR from an emotional, reactive cost center into a quantifiable, ROI-positive talent engine. We don't just predict who leaves—we empower leaders to keep them. Thank you, and we look forward to your questions!"*

---

### 5.4 Stagecraft & Live Demo Best Practices

| Technique | Do This | Avoid This |
| :--- | :--- | :--- |
| **Pacing & Mouse Movement** | Move your cursor with deliberate, smooth motions. Pause for 1–2 seconds on charts to let judges visually register the numbers. | Don't frantically wave your mouse around or click back and forth between tabs before the judges can read the headers. |
| **The "Anchor Persona" Rule** | Follow **one employee's story** (e.g., Swati Rao, EMP-1939) from detection → diagnosis → simulation → committed ROI → 1-on-1 plan. | Don't jump between 10 random employees; judges will lose the narrative thread. |
| **Theme Polish** | Click the Moon/Sun icon once in the top bar to show that both Dark Mode and Light Mode are pixel-perfect with custom design tokens. | Don't toggle the theme multiple times rapidly. |
| **If a Judge Interrupts** | Stop immediately, smile, answer their question directly in 15 seconds, and pivot smoothly back into the demo flow. | Don't say "I'll cover that later" or talk over the judge. |
| **If Wi-Fi Drops** | Remain calm. Say: *"Because our frontend and FastAPI inference run locally in memory, our platform functions flawlessly without external cloud latency."* | Don't panic or refresh the browser frantically. |

---

### 5.5 Anticipated Judge Questions & Winning Answers

#### Q1: "How do you avoid bias in your predictions?"
> **Winning Answer:** *"Great question, and we want to be straight about it. Today the model does see demographic fields from the IBM dataset, such as Age, Gender, and Marital Status, and Age is its second-most important feature. That's exactly why we show feature importances and the confusion matrix in the ML Engine tab: bias has to be visible before it can be fixed. Our next step is to retrain without demographic fields and compare accuracy, keeping the behavioral and economic drivers: compensation parity, promotion lag, and the overtime burnout index."*
>
> *(Note for presenters: the pipeline currently drops only `EmployeeCount`, `Over18`, `StandardHours`, and `EmployeeNumber`. Do not claim demographics are excluded.)*

#### Q2: "How is this different from existing HR tools like Workday or BambooHR?"
> **Winning Answer:** *"Existing HR systems are systems of record—they store static records and tell you who resigned last month. RetentionAI is a **system of intelligence and intervention**. We provide real-time ML flight probabilities, an interactive What-If Simulator that models financial ROI before spending budget, and an AI Copilot that drafts personalized 1-on-1 manager talking points."*

#### Q3: "Can the model handle new data or different industries?"
> **Winning Answer:** *"Yes. The training pipeline in `ml_pipeline.py` is fully scripted: point it at a new CSV with the same columns, run it, and it refits all five models, picks the champion, and saves the model, preprocessor, and metrics that the API loads at startup. Wiring that into a one-click upload-and-retrain flow in the UI is next on our roadmap."*
>
> *(Note for presenters: the 'Trigger Model Re-Training' button in the ML Engine tab is a UI mock-up. It shows a toast after 2 seconds and does not retrain anything, and there is no dataset upload. Do not click it as proof of retraining.)*

#### Q4: "How is sensitive employee salary and email data protected?"
> **Winning Answer:** *"Honestly, in this hackathon build it isn't yet, which is why we only run it on the public IBM dataset and locally. The role switcher controls what each persona sees in the UI, but it is not enforced on the server. Before real employee data goes in, we'd add login with role checks on every API endpoint, encrypt compensation and contact fields at rest, restrict CORS to our own frontend, and put it behind HTTPS."*
>
> *(Note for presenters: the running app has no database, no encryption, no API authentication, and no anonymized query mode. `backend/database.py` and `backend/security.py` contain an unused SQLite + Fernet prototype that the API never imports. Do not claim encryption is in place.)*

#### Q5: "Wait, ₹1.17 Lakhs cost and ₹17.51 Lakhs replacement cost avoided does not equal 6.3× ROI under standard formulas (₹17.51L / ₹1.17L = 15.0×). How do those numbers reconcile?"
> **Winning Answer (Delivered with a confident smile):**
> *"That is a very sharp question, and it reflects the difference between a risk-adjusted model and a deterministic calculation.*
> 
> *1. **The ₹17.51 Lakhs figure is Gross Replacement Exposure:** At a benchmark of 1.5× annual CTC (recruiting fees, onboarding, ramp lag, lost accounts), replacing Swati (₹11.67L CTC) costs ₹17.51 Lakhs.*
> *2. **The ML Model Calculates Probabilistic Risk Reduction ($\Delta$):** No HR intervention guarantees 100% retention. Re-scoring Swati with the levers applied reduces her flight risk from 80% down to 38%—an absolute **42 percentage-point risk reduction** ($0.42$).*
> *3. **The Risk-Adjusted Expected Savings:** The expected savings is $\Delta \text{Risk} \times \text{Gross Exposure} = 42\% \times ₹17.51\text{ Lakhs} = \mathbf{₹7.35\text{ Lakhs}}$.*
> *4. **The 6.3× Multiplier:** Dividing our **Risk-Adjusted Expected Savings (₹7.35 Lakhs)** by the **Intervention Package Cost (₹1.17 Lakhs)** gives:
> $$\frac{₹7.35\text{ Lakhs}}{₹1.17\text{ Lakhs}} \approx \mathbf{6.3\times \text{ Expected ROI Payoff}} \quad (\text{or } +530\% \text{ Net ROI})$$
> *5. **The Deterministic Alternative (15.0×):** If a CFO prefers the realization view—assuming the employee stays and the full ₹17.51L loss is avoided—the Gross Benefit-Cost Ratio is $\frac{₹17.51\text{L}}{₹1.17\text{L}} = \mathbf{15.0\times}$ ($1,400\%$ Net ROI). We deliberately highlight the conservative **6.3× Risk-Adjusted ROI** so HR never over-promises to finance."*

#### Q6: "Does a pay raise actually reduce attrition in your model?"
> **Answer:** *"Honestly, very little on its own, and the platform shows that rather than hiding it. Across the 141 at-risk employees paid below market, the model predicts a 10% raise lowers average risk by under 1 point, a 0.2× return. Overtime is the dominant lever: capping it lowers average risk by about 33 points for at-risk employees working overtime. Ask the Copilot 'What levers have the biggest retention ROI?' and it ranks them live from the model."*

---

## 6. Project Directory Sitemap

```
Retention-AI/
├── HR_Analytics.csv             # The benchmark dataset (1,470 records)
├── README.md                    # Quickstart & installation guide
├── run.sh                       # One-click startup script (macOS/Linux)
├── run.bat                      # One-click startup script (Windows)
├── venv/                        # Python virtual environment
├── backend/
│   ├── main.py                  # FastAPI REST API, endpoints & AI Copilot logic
│   ├── ml_pipeline.py           # Machine learning training & feature engineering
│   ├── best_model.joblib        # Serialized champion soft-voting ensemble
│   ├── preprocessor.joblib      # Serialized Scikit-Learn ColumnTransformer
│   ├── model_metrics.json       # Exported accuracy, ROC-AUC, confusion matrix
│   ├── database.py              # Unused prototype: SQLite storage with Fernet encryption (not imported by the API)
│   ├── security.py              # Unused prototype: hashing & encryption helpers (only database.py uses them)
│   ├── export_offline_snapshot.py # Writes the frontend's offline fallback data from the real model
│   └── requirements.txt         # FastAPI, scikit-learn, joblib, pandas dependencies
└── frontend/
    ├── src/
    │   ├── App.jsx              # Main React application & all 8 view controllers
    │   ├── App.css              # Custom design system (Dark & Light tokens)
    │   ├── index.css            # Base typography & CSS resets
    │   ├── main.jsx             # React DOM root entry point
    │   └── data/
    │       ├── offlineSnapshot.json # Offline fallback: real API output, regenerated by backend/export_offline_snapshot.py
    │       └── playbook.js      # Retention policy playbook content
    ├── package.json             # React 19, Vite, Lucide, Recharts dependencies
    └── vite.config.js           # Vite development server configuration
```
