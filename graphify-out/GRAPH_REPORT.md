# Graph Report - Retention-AI  (2026-12-15)

## Corpus Check
- 33 files · ~26,342 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 3, .joblib 2, .css 2)

## Summary
- 313 nodes · 642 edges · 11 communities (9 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `18ff856e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Frontend Tooling Deps
- Data Layer & Generators
- App.jsx
- ML Training Pipeline
- main.py
- 3. End-to-End Navigation & Feature Guide
- RetentionAI – Enterprise AI‑Powered Workforce Retention Platform
- App.jsx
- Launch Script
- React + Vite
- AttritionAnalyzer

## God Nodes (most connected - your core abstractions)
1. `App()` - 19 edges
2. `Avatar()` - 16 edges
3. `react` - 14 edges
4. `shortDept()` - 13 edges
5. `inrShort()` - 13 edges
6. `RiskPill()` - 13 edges
7. `RetentionPlan()` - 12 edges
8. `Matrix()` - 12 edges
9. `lucide-react` - 12 edges
10. `get_db_connection()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `predict_risk_pct()` --calls--> `add_engineered_features()`  [EXTRACTED]
  backend/main.py → backend/ml_pipeline.py
- `App()` --calls--> `Departments()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/pages/Departments.jsx
- `App()` --calls--> `Matrix()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/pages/Matrix.jsx
- `App()` --calls--> `Overview()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/pages/Overview.jsx
- `App()` --calls--> `People()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/pages/People.jsx

## Import Cycles
- None detected.

## Communities (11 total, 2 thin omitted)

### Community 0 - "Frontend Tooling Deps"
Cohesion: 0.08
Nodes (35): dependencies, axios@^1.14.0, lucide-react@^1.7.0, react@^19.2.4, react-dom@^19.2.4, devDependencies, eslint@^9.39.4, @eslint/js@^9.39.4 (+27 more)

### Community 1 - "Data Layer & Generators"
Cohesion: 0.19
Nodes (13): generate_mock_data(), authenticate(), get_db_connection(), get_employee_data(), init_db(), insert_employee(), update_employee_metrics(), generate_healthcare_attrition_csv() (+5 more)

### Community 2 - "App.jsx"
Cohesion: 0.13
Nodes (41): Lever(), RetentionPlan(), Avatar(), RiskPill(), Stat(), RETENTION_PLAYBOOK, API_BASE_URL, currentLevers() (+33 more)

### Community 3 - "ML Training Pipeline"
Cohesion: 0.11
Nodes (6): init_service(), add_engineered_features(), build_preprocessor(), find_dataset_path(), load_and_preprocess_data(), train_and_evaluate_models()

### Community 4 - "main.py"
Cohesion: 0.05
Nodes (31): frontend_model_metrics(), main_export(), apply_levers(), avg_effect(), cohort_lever_effects(), commit_intervention(), CommitInterventionRequest, copilot_query() (+23 more)

### Community 5 - "3. End-to-End Navigation & Feature Guide"
Cohesion: 0.06
Nodes (35): 1. System Architecture & Tech Stack (For Beginners), 2.1 The Training Dataset, 2.2 Feature Engineering (The Secret Sauce), 2.3 The Champion Soft-Voting Ensemble, 2.4 Model Performance Metrics, 2. Machine Learning Deep-Dive (How the AI Predicts Attrition), 3. End-to-End Navigation & Feature Guide, 4. Role-Based Access Control (RBAC) Walkthrough (+27 more)

### Community 6 - "RetentionAI – Enterprise AI‑Powered Workforce Retention Platform"
Cohesion: 0.11
Nodes (16): 1️⃣ Clone the repo, 2️⃣ Backend (FastAPI), 3️⃣ Frontend (React + Vite), 4️⃣ One‑click script (macOS / Linux), 🔌 API Reference (FastAPI), 🏗️ Architecture Overview, 📞 Contact & Acknowledgements, 🤝 Contributing (+8 more)

### Community 7 - "App.jsx"
Cohesion: 0.12
Nodes (26): App(), initialDark(), initialRole(), NO_FILTERS, scrollBehavior(), Alerts(), Copilot(), Schedule() (+18 more)

### Community 9 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the ESLint configuration, React Compiler, React + Vite

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.jsx` to `Frontend Tooling Deps`, `App.jsx`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `App()` (e.g. with `initialDark()` and `initialRole()`) actually correct?**
  _`App()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Frontend Tooling Deps` be split into smaller, more focused modules?**
  _Cohesion score 0.07539118065433854 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `App.jsx` to `Frontend Tooling Deps`, `App.jsx`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13019607843137254 - nodes in this community are weakly interconnected._
- **Why does `RetentionAI: Master Architectural Blueprint, Navigation Guide & Judge Presentation Manual` connect `3. End-to-End Navigation & Feature Guide` to `RetentionAI – Enterprise AI‑Powered Workforce Retention Platform`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `ML Training Pipeline` be split into smaller, more focused modules?**
  _Cohesion score 0.11 - nodes in this community are weakly interconnected._