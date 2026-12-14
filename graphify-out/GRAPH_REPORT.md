# Graph Report - Retention-AI  (2026-12-15)

## Corpus Check
- 19 files · ~31,925 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 2, .joblib 2, .css 2)

## Summary
- 244 nodes · 381 edges · 12 communities (10 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d6ccaef0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Frontend Tooling Deps
- Data Layer & Generators
- React Dashboard UI
- ML Training Pipeline
- main.py
- 3. End-to-End Navigation & Feature Guide
- RetentionAI – Enterprise AI‑Powered Workforce Retention Platform
- 5.5 Anticipated Judge Questions & Winning Answers
- Launch Script
- React + Vite
- AttritionAnalyzer
- get

## God Nodes (most connected - your core abstractions)
1. `get_db_connection()` - 11 edges
2. `RetentionAI – Enterprise AI‑Powered Workforce Retention Platform` - 11 edges
3. `3. End-to-End Navigation & Feature Guide` - 10 edges
4. `AttritionAnalyzer` - 9 edges
5. `train_and_evaluate_models()` - 9 edges
6. `predict_risk_pct()` - 8 edges
7. `record_intervention()` - 8 edges
8. `copilot_query()` - 8 edges
9. `RetentionAI: Master Architectural Blueprint, Navigation Guide & Judge Presentation Manual` - 8 edges
10. `simulate_with_model()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `init_service()` --calls--> `train_and_evaluate_models()`  [EXTRACTED]
  backend/main.py → backend/ml_pipeline.py
- `predict_risk_pct()` --calls--> `add_engineered_features()`  [EXTRACTED]
  backend/main.py → backend/ml_pipeline.py
- `init_service()` --calls--> `add_engineered_features()`  [EXTRACTED]
  backend/main.py → backend/ml_pipeline.py
- `generate_mock_data()` --calls--> `get_db_connection()`  [EXTRACTED]
  backend/data_generator.py → backend/database.py
- `generate_mock_data()` --calls--> `init_db()`  [EXTRACTED]
  backend/data_generator.py → backend/database.py

## Import Cycles
- None detected.

## Communities (12 total, 2 thin omitted)

### Community 0 - "Frontend Tooling Deps"
Cohesion: 0.07
Nodes (37): dependencies, axios@^1.14.0, lucide-react@^1.7.0, react-dom@^19.2.4, recharts@^3.8.1, devDependencies, eslint@^9.39.4, @eslint/js@^9.39.4 (+29 more)

### Community 1 - "Data Layer & Generators"
Cohesion: 0.19
Nodes (13): generate_mock_data(), authenticate(), get_db_connection(), get_employee_data(), init_db(), insert_employee(), update_employee_metrics(), generate_healthcare_attrition_csv() (+5 more)

### Community 2 - "React Dashboard UI"
Cohesion: 0.20
Nodes (13): react@^19.2.4, App(), getInitialRole(), getInitialTab(), getInitialTheme(), highestRiskEmployee(), ROLE_PERMISSIONS, VALID_TABS (+5 more)

### Community 3 - "ML Training Pipeline"
Cohesion: 0.12
Nodes (4): build_preprocessor(), find_dataset_path(), load_and_preprocess_data(), train_and_evaluate_models()

### Community 4 - "main.py"
Cohesion: 0.08
Nodes (21): apply_levers(), avg_effect(), cohort_lever_effects(), commit_intervention(), CommitInterventionRequest, copilot_query(), CopilotRequest, describe_effect() (+13 more)

### Community 5 - "3. End-to-End Navigation & Feature Guide"
Cohesion: 0.09
Nodes (22): 1. System Architecture & Tech Stack (For Beginners), 2.1 The Training Dataset, 2.2 Feature Engineering (The Secret Sauce), 2.3 The Champion Soft-Voting Ensemble, 2.4 Model Performance Metrics, 2. Machine Learning Deep-Dive (How the AI Predicts Attrition), 3. End-to-End Navigation & Feature Guide, 4. Role-Based Access Control (RBAC) Walkthrough (+14 more)

### Community 6 - "RetentionAI – Enterprise AI‑Powered Workforce Retention Platform"
Cohesion: 0.11
Nodes (16): 1️⃣ Clone the repo, 2️⃣ Backend (FastAPI), 3️⃣ Frontend (React + Vite), 4️⃣ One‑click script (macOS / Linux), 🔌 API Reference (FastAPI), 🏗️ Architecture Overview, 📞 Contact & Acknowledgements, 🤝 Contributing (+8 more)

### Community 7 - "5.5 Anticipated Judge Questions & Winning Answers"
Cohesion: 0.12
Nodes (16): 5.1 The 60-Second Elevator Pitch, 5.2 The 3-Minute Live Demo Script (Step-by-Step), 5.3 The Live Demo Explanation Workflow (How to Present to Judges on Stage), 5.4 Stagecraft & Live Demo Best Practices, 5.5 Anticipated Judge Questions & Winning Answers, 5. Hackathon & Judge Pitch Guide, ⏱️ Phase 1: The Hook & Business Context (0:00 – 0:30), ⏱️ Phase 2: Macro-to-Micro Diagnostics (0:30 – 1:15) (+8 more)

### Community 9 - "React + Vite"
Cohesion: 0.50
Nodes (3): Expanding the ESLint configuration, React Compiler, React + Vite

### Community 11 - "get"
Cohesion: 0.10
Nodes (9): get_department_breakdown(), get_employees(), get_interventions(), get_manager_talking_points(), get_model_metrics(), get_risk_anomaly_alerts(), get_talent_matrix(), get_workforce_kpis() (+1 more)

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `RetentionAI: Master Architectural Blueprint, Navigation Guide & Judge Presentation Manual` connect `3. End-to-End Navigation & Feature Guide` to `RetentionAI – Enterprise AI‑Powered Workforce Retention Platform`, `5.5 Anticipated Judge Questions & Winning Answers`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `Frontend Tooling Deps` be split into smaller, more focused modules?**
  _Cohesion score 0.07307692307692308 - nodes in this community are weakly interconnected._
- **Why does `AttritionAnalyzer` connect `AttritionAnalyzer` to `ML Training Pipeline`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `ML Training Pipeline` be split into smaller, more focused modules?**
  _Cohesion score 0.11857707509881422 - nodes in this community are weakly interconnected._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08350951374207188 - nodes in this community are weakly interconnected._
- **Should `3. End-to-End Navigation & Feature Guide` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `RetentionAI – Enterprise AI‑Powered Workforce Retention Platform` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._