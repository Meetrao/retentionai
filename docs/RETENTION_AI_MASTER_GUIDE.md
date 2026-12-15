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
    D --> E["React 19 Web App"]
    E --> F["1. Overview: headline, departments, 9-box"]
    E --> G["2. People: list + profile with what-if levers"]
    E --> H["3. Plans: saved plans + playbook"]
    E --> I["4. Copilot & 1-on-1 guides"]
```

---

## 1. System Architecture & Tech Stack (For Beginners)

The system is organized into three decoupled layers: **Machine Learning Core**, **FastAPI Backend**, and **React 19 Frontend**.

```mermaid
flowchart LR
    subgraph Frontend ["Frontend (Port 5173)"]
        UI["React 19 + Vite"]
        CSS["Custom Enterprise Design System"]
        Icons["Lucide Icons, HTML/CSS charts"]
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
| **Styling & Aesthetics** | **Vanilla CSS & Tokens** | High-performance CSS custom properties (variables) for instant light/dark theme switching (light by default), a people-first layout (top-bar sections, a list-and-profile workspace), a deep navy headline band, ultramarine for bars, buttons and active states, red only for critical risk, and Geist as the single typeface, and responsive grid layouts without Tailwind overhead. |
| **Icons & Visuals** | **Lucide React + HTML/CSS** | SVG icons; bar charts, the 9-box and the confusion matrix are plain HTML and CSS, so there is no charting library. |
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

RetentionAI is a people-first workspace: up to seven sections in a top bar (which ones depends on the role), and every employee action happens on that person's profile. Below 1240 px wide the tabs fold into a section menu.

```
┌────────────────────────────────────────────────────────────────────────┐
│ RetentionAI  Overview People Matrix Depts Simulator Plans  [Copilot] 🔔 ◐ │
├────────────────────────────────────────────────────────────────────────┤
│ People:                                                                │
│ ┌───────────────────────┬────────────────────────────────────────────┐ │
│ │ Search, department,   │ Profile: why the model flags them,         │ │
│ │ risk-tier chips, sort │ key facts, talking points, 1-on-1,         │ │
│ │                       │ Ask Copilot                                │ │
│ │ List of people,       │ Test a retention plan: levers → predicted  │ │
│ │ highest risk first    │ risk, cost, return → Save plan             │ │
│ └───────────────────────┴────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

Every view has its own URL (`#/overview`, `#/people`, `#/people/EMP-1939`, `#/matrix`, `#/matrix/Sales`, `#/departments`, `#/simulator/EMP-1939`, `#/plans`, `#/model`), so the browser's back button and shared links work.

---

### Overview (`#/overview`)
* **Purpose:** The workforce at a glance, and a way into the right group of people.
* **What You See:**
  1. **Navy headline band:** "164 people are likely to leave. ₹34.89 Cr is at stake if they do." with four figures:
     * *Average predicted risk:* Average model flight probability (27.9%; historical attrition in the dataset is 16.1%). The note shows how much saved retention plans have lowered that average since the backend started (−0.05 points from the 2 seeded plans). The dataset has no history, so there is no month-over-month figure.
     * *At high or critical risk:* 164 employees with a predicted risk of 60% or more (81 of them Critical).
     * *Replacement cost at stake:* Risk-weighted replacement cost for those 164 employees (₹34.89 Crores).
     * *Return on saved plans:* Model-predicted replacement cost avoided across every saved plan, divided by what those plans cost (5.5× from the 2 sample plans; ₹23.1 Lakhs protected). It updates each time a plan is saved.
     * *Review the 164 people* opens People filtered to Critical and High.
  2. **Risk by department:** Average predicted risk for Sales (33.5%), HR (30%) and R&D (25.1%). Click a department to list its people.
  3. **Performance against risk (9-box):** Performance band against risk band, with counts. The red box is high performers at high risk (103 people). Click any box to list exactly those people.
  4. **Needs attention:** The six highest predicted risks, each opening that person's profile.

---

### People (`#/people`, `#/people/<id>`)
* **Purpose:** Find someone, understand why they might leave, and test a plan for them, all on one screen.
* **The list (left):**
  * **Search** by name, role or employee ID. Names repeat across the 1,470 records, so use the ID (e.g. `EMP-1939`) to find one specific person.
  * **Department** dropdown, **risk-tier chips** (Critical, High, Medium, Low; several can be on at once) and **sort** (highest risk, furthest below market pay, most overtime, name).
  * Filters set from the Overview (a department or a 9-box box) appear as a removable chip.
  * **Export** (HR Executive only) downloads the filtered list as CSV.
* **The profile (right):**
  * **Why the model flags them:** the primary drivers, plus pay, pay versus market, overtime, time since promotion, tenure and satisfaction.
  * **Talking points:** a three-phase 1-on-1 guide from `/api/workflow/talking-points` (rapport, root-cause questions, commitments) and the levers to offer.
  * **Schedule 1-on-1:** pick a slot; the request goes to `/api/workflow/schedule-meeting`.
  * **Ask Copilot:** opens the Copilot with a retention-plan request for this person's ID.
* **Test a retention plan:**
  * Levers: **pay rise** (0–30%), **overtime cap** (0–40 h/month), **remote days** (0–5 a week), **retention bonus** (₹0–5 L) and **fast-track promotion**.
  * Two presets: **Suggested** (+12%, 15 h, 3 days, promotion, ₹1.5 L bonus, the default) and **No change** (the person's current state), which is the clean starting point for a live demo.
  * **How it works:** Each lever edits the employee's actual model inputs, and the champion ensemble re-scores them through `/api/predict/simulate`. Pay rise and bonus raise `MonthlyIncome`; overtime above 20 hrs/month sets `OverTime = Yes`; fast-track promotion resets `YearsSinceLastPromotion` to 0. The dataset has no remote-work column, so remote days shorten `DistanceFromHome` in proportion to office days. That one is a modelling assumption, not something the model learned.
  * **Outcome panel:** predicted risk before and after, plan cost, expected loss avoided and return. For Swati Rao (EMP-1939, ₹11.67L CTC, ₹17.51L replacement cost), a +10% raise plus a 12-hour overtime cap cuts risk from 80% to 38%, avoiding ₹7.35 Lakhs in expected loss for a ₹1.17 Lakhs package: **6.3× return**.
  * **Save plan** (HR Executive) or **Propose plan** (Team Lead) records it through `/api/interventions/commit`. The log is held in server memory, so it resets when the backend restarts.

---

### Talent matrix (`#/matrix`, `#/matrix/<department>`)
* **Purpose:** See the whole workforce by performance (rows) against predicted risk (columns).
* **Features:**
  * Nine named groups, from *Star anchors* (high performers, low risk) to *Critical stars at risk* (high performers, high risk, the urgent group). Each box shows headcount, share, average risk and replacement cost at stake.
  * Department filter, kept in the URL.
  * Pick a box to see its recommended approach and everyone in it, highest risk first. *Open in People* carries the box and department over as filters.

---

### Departments (`#/departments`)
* **Purpose:** Where risk concentrates and why.
* **Features:**
  * Side-by-side table: people, average risk, high-risk count, average pay, pay against market, overtime and cost at stake.
  * A card per department with the same figures plus satisfaction, the three most common reasons, the riskiest roles and the three people to talk to first.
  * Search by department or role; links to that department in People and in the talent matrix.

---

### Simulator (`#/simulator`, `#/simulator/<id>`)
* **Purpose:** Test a retention plan for anyone without opening their profile first.
* **Features:** search by name, role or ID, or pick from the five highest risks; the same levers and model re-score as the profile, and *Save plan* / *Propose plan*.

---

### Plans (`#/plans`)
* **Purpose:** What has been committed, and the approaches to draw on.
* **Features:**
  * Summary: plans saved, average risk reduction, spend committed, expected loss avoided and its return.
  * **Saved plans** table: employee, plan, risk before → after, cost, return and status. Click a row to open that person.
  * **Playbook:** standard approaches (compensation, work-life balance, career growth, flexibility) with who they suit, cost and time to start. This is guidance written by the team, not model output.

---

### Model (`#/model`)
* **Purpose:** Show how good the model is, in plain words.
* **Features:**
  * Accuracy (86.05%), ROC-AUC (0.811), precision (57.5%) and recall (48.94%), each with a one-line explanation.
  * **What the model weighs most:** feature importances from the Random Forest, with readable names (top 5: Monthly income, Age, Total years working, Income per year of experience, Daily rate).
  * **Results on held-out employees:** the confusion matrix on 294 test employees, labelled as correctly cleared, false alarms, missed leavers and caught leavers (23 of 47 leavers caught).

---

### Global Feature: Copilot
* **Access:** The *Copilot* button in the top bar, or *Ask Copilot* on any profile.
* **Capabilities:**
  * Natural language questions across the dataset, answered from the model's scores by `/api/copilot/query`.
  * Example prompts: *"Who is at risk due to overtime and burnout?"* or *"What levers have the biggest retention ROI?"*. Lever effects in these answers (e.g., an overtime cap lowering average risk by 32.7 points for the 108 at-risk employees working overtime) are measured live with the champion model.
  * People named in an answer appear as cards; clicking one opens their profile.
  * For one specific employee, use *Ask Copilot* on their profile, or type their ID (e.g., *"Draft a 1-on-1 retention plan for EMP-1939"*). Avoid typing a name: names repeat across the dataset, and the copilot picks the first match.

### Global Feature: Alerts
* The bell lists critical and high flight-risk alerts from `/api/alerts`. Clicking one opens that person's profile.

---

## 4. Role-Based Access Control (RBAC) Walkthrough

RetentionAI includes a **role menu** at the right of the top bar that adapts the application interface based on corporate governance roles.

> **Note:** the roles only change what the React UI shows. There is no login, and the API has no authentication and allows requests from any origin (CORS `*`), so anyone who can reach port 8000 can call every endpoint. Treat this as a demo of role-based views, not as access control.

```mermaid
graph TD
    User["Corporate User"] --> Switcher["Top Bar Persona Switcher"]
    Switcher --> R1["HR Executive (CHRO / VP People)"]
    Switcher --> R2["Team Lead (Engineering / Sales Manager)"]
    Switcher --> R3["Data Analyst (ML Engineer / People Analytics)"]

    R1 --> P1["Sections:<br/>• Overview (home)<br/>• People (CSV export)<br/>• Talent matrix<br/>• Departments<br/>• Simulator<br/>• Plans<br/>Saves plans as Approved"]
    R2 --> P2["Sections:<br/>• People (home)<br/>• Talent matrix<br/>• Simulator<br/>• Plans<br/>Proposes plans for approval"]
    R3 --> P3["Sections:<br/>• Model (home)<br/>• Overview<br/>• People<br/>• Talent matrix<br/>• Departments<br/>• Simulator"]
```

---

## 5. Hackathon & Judge Pitch Guide

When presenting RetentionAI to judges, follow this battle-tested, high-impact structure:

### 5.1 The 60-Second Elevator Pitch
> *"Judges, employee turnover is a multi-crore crisis that most companies only diagnose during exit interviews—after the talent has already left. **RetentionAI** is an enterprise-grade platform that predicts attrition before it happens. Powered by a soft-voting ensemble of 5 machine learning models trained on 1,470 employee records, our platform doesn't just score flight risk—it diagnoses why an employee is unhappy and lets managers test salary adjustments, overtime caps, and remote days with verifiable ROI. Today, we turn HR from a cost center into a strategic value engine."*

---

### 5.2 The 3-Minute Live Demo Script (Step-by-Step)

| Step | Action on Screen | What to Say |
| :---: | :--- | :--- |
| **1** | Open **Overview** (`#/overview`) | *"We start on the Overview. The headline says it plainly: across 1,470 staff, 164 people are likely to leave, and ₹34.89 Crores is at stake if they do. Sales carries the most risk."* |
| **2** | Click the red **high performers at high risk** box in the 9-box | *"This grid crosses performance with predicted risk. The red box is the one that hurts: 103 high performers at high risk. One click lists exactly those people."* |
| **3** | Search `EMP-1939` in People, click **No change**, then move the levers | *"Here is Swati Rao, a Research Scientist at 80% risk with ₹17.51 Lakhs in replacement cost. Watch: a 10% raise barely moves her (80% to 79%). Cap her overtime at 12 hours and the model re-scores her at 38%, a 42-point drop. That avoids ₹7.35 Lakhs in expected loss for a ₹1.17 Lakhs package, a 6.3× return. I click Save plan, and it's logged."* |
| **4** | On Swati's profile, click **Talking points**, then **Ask Copilot** | *"Managers don't have to guess how to hold the conversation. The 1-on-1 guide and the Copilot are built from Swati's own risk drivers."* |
| **5** | Switch the role menu to **Data Analyst** | *"For governance, the Data Analyst view opens on the model: 86.05% accuracy, 0.811 ROC-AUC, what the model weighs most, and how it did on 294 employees it never saw."* |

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
      Overview headline and departments: 4: Presenter, Judges
      9-box: high performers at high risk: 5: Judges
      Find Swati Rao in People: 5: Judges
    section Phase 3: The "Aha!" Climax (1:15 - 2:15)
      Live retention-plan levers: 5: Presenter, Judges
      Real-Time ROI calculation: 5: Judges
      AI Copilot 1-on-1 talking points: 5: Judges
    section Phase 4: Credibility & Close (2:15 - 3:00)
      Switch to the Data Analyst view: 4: Judges
      ML Ensemble benchmarks & security: 5: Judges
      Strong business closing statement: 5: Presenter
```

---

#### ⏱️ Phase 1: The Hook & Business Context (0:00 – 0:30)
* **Screen State:** Stay on the **Overview (`#/overview`)**. Do not click anything yet.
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
  1. **On the Overview:** Point to the headline and the *Risk by department* panel.
     * *Talking Point:* *"At the executive level, leadership immediately sees that while average flight risk is 25.1% in R&D, our Sales department is running at 33.5%, the highest of any division."*
  2. **Point to the 9-box (*Performance against risk*):**
     * *Talking Point:* *"Traditional HR tools use static 9-boxes based on manager gut-feel. Ours is calculated from the model's scores. The red box is high performers who are quietly burning out: 103 people needing urgent attention."*
  3. **Click the red box:** People opens with exactly those 103 people, highest risk first, and a chip showing the filter.
     * *Talking Point:* *"One click and we have the list, sorted by risk. Every row opens a full profile."*
  4. **Find one person:** Type `EMP-1939` in the People search.
     * *Talking Point:* *"And if a manager wants one specific person, they search by ID. Here is Swati Rao."*

---

#### ⏱️ Phase 3: The "Aha!" Climax — Interactive Simulation & AI Copilot (1:15 – 2:15)
* **Goal:** Deliver the peak emotional and technological payoff of your pitch.
* **Choreographed Actions:**
  1. **Open Swati Rao (EMP-1939):** Click her row. The profile shows why the model flags her.
     * *Talking Point:* *"Swati is a Research Scientist. Her flight risk is 80% (Critical), driven by 35 hours of monthly overtime and pay at just 37% of our market benchmark. Her replacement cost alone is ₹17.51 Lakhs."*
  2. **Click "No change"** in *Test a retention plan*. All levers go to her current state (no raise, 35 h overtime, no remote days, no promotion, no bonus) and predicted risk shows 80%.
  3. **Move the levers live on screen:**
     * Slide **Pay rise** to **+10%**. Risk barely moves (80% → 79%).
     * Slide **Overtime cap** down from 35 to **12 hours**. Risk drops to **38%**.
     * *Talking Point:* *"Watch the screen. Each time I move a lever, our champion model re-scores her actual profile. Notice something: the 10% raise alone barely changes her risk. It's the overtime cap that brings her from 80% down to 38%, a 42-point reduction. That's the insight a spreadsheet won't give you: for Swati, money isn't the fix, workload is. Removing 42 points of flight probability avoids ₹7.35 Lakhs in expected turnover loss, against a ₹1.17 Lakhs package. That is a **6.3× return**."*
     * *If asked why keep the raise at all:* the model scores the overtime cap alone at 36%, slightly better than with the raise (38%). Be candid that the raise is there as a fairness correction for very low pay, not because the model predicts it reduces risk.
  4. **Click "Save plan":** The toast confirms it, and the plan appears under **Plans**.
     * *Talking Point:* *"When the manager saves, this plan doesn't disappear into a slide deck. It is logged for auditability and budgeting, and the Overview's return figure updates from it."*
  5. **Click "Talking points", then "Ask Copilot"** on her profile.
     * *Talking Point:* *"Finally, most team leads aren't executive coaches. They don't know how to start an awkward retention conversation. The 1-on-1 guide and the Copilot are built from Swati's own workload and pay drivers."*
  6. **Reset between rehearsals:** saved plans live in server memory, and saving Swati's plan lowers her stored risk. Restart the backend before the real demo so she starts at 80% again.

---

#### ⏱️ Phase 4: Technical Governance & Strong Close (2:15 – 3:00)
* **Goal:** Prove technical depth, data privacy, and leave a memorable impression.
* **Choreographed Actions:**
  1. **Switch the role menu (top right) to "Data Analyst":** The app opens on **Model (`#/model`)**.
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
| **The "Anchor Persona" Rule** | Follow **one employee's story** (e.g., Swati Rao, EMP-1939) from detection → diagnosis → plan → saved return → 1-on-1 guide. | Don't jump between 10 random employees; judges will lose the narrative thread. |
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
> **Winning Answer:** *"Existing HR systems are systems of record—they store static records and tell you who resigned last month. RetentionAI is a **system of intelligence and intervention**. We provide real-time ML flight probabilities, what-if levers on every profile that model the financial return before any budget is spent, and an AI Copilot that drafts personalized 1-on-1 manager talking points."*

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
├── README.md                    # Quickstart & installation guide
├── run.sh                       # One-click startup script (macOS/Linux)
├── run.bat                      # One-click startup script (Windows)
├── venv/                        # Python virtual environment
├── backend/
│   ├── HR_Analytics.csv         # The benchmark dataset (1,470 records)
│   ├── main.py                  # FastAPI REST API, endpoints & AI Copilot logic
│   ├── ml_pipeline.py           # Machine learning training & feature engineering
│   ├── best_model.joblib        # Serialized champion soft-voting ensemble
│   ├── preprocessor.joblib      # Serialized Scikit-Learn ColumnTransformer
│   ├── model_metrics.json       # Exported accuracy, ROC-AUC, confusion matrix
│   ├── database.py              # Unused prototype: SQLite storage with Fernet encryption (not imported by the API)
│   ├── security.py              # Unused prototype: hashing & encryption helpers (only database.py uses them)
│   ├── export_offline_snapshot.py # Writes the frontend's offline fallback data from the real model
│   ├── requirements.txt         # Runtime dependencies (FastAPI, scikit-learn, pandas, joblib); Vercel installs these
│   └── requirements-extras.txt  # cryptography/bcrypt for the unused database.py/security.py prototypes
└── frontend/
    ├── src/
    │   ├── App.jsx              # App shell: top bar, routing, roles, overlays
    │   ├── App.css              # Design tokens (light & dark) and all component styles
    │   ├── index.css            # CSS resets
    │   ├── main.jsx             # React DOM root entry point
    │   ├── lib.js               # API helpers, roles, formatting, lever presets
    │   ├── useWorkforce.js      # Loads all API data, offline fallback, saving plans
    │   ├── pages/               # Overview, People, Matrix, Departments, Simulator, Plans, Model
    │   ├── components/          # Shared UI (avatar, risk pill, modal) and overlays (Copilot, alerts, 1-on-1)
    │   └── data/
    │       ├── offlineSnapshot.json # Offline fallback: real API output, regenerated by backend/export_offline_snapshot.py
    │       └── playbook.js      # Retention policy playbook content
    ├── package.json             # React 19, Vite, Lucide dependencies
    └── vite.config.js           # Vite development server configuration
```
