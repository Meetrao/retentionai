import os
import re
import json
import joblib
import numpy as np
import pandas as pd
from typing import Optional, List, Dict, Any, Tuple
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ml_pipeline import add_engineered_features

app =FastAPI(title="RetentionAI Backend & ML Service", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# The CSV sits in the repo root; a deployed bundle may carry it beside main.py instead.
DATASET_PATH = next(
    (p for p in (os.path.abspath(os.path.join(d, name))
                 for d in (os.path.join(BASE_DIR, '..'), BASE_DIR)
                 for name in ('HR_Analytics.csv.csv', 'HR_Analytics.csv'))
     if os.path.exists(p)),
    os.path.abspath(os.path.join(BASE_DIR, '..', 'HR_Analytics.csv')),
)

# Load Model Artifacts
MODEL_PATH = os.path.join(BASE_DIR, 'best_model.joblib')
PREPROCESSOR_PATH = os.path.join(BASE_DIR, 'preprocessor.joblib')
METRICS_PATH = os.path.join(BASE_DIR, 'model_metrics.json')

model = None
preprocessor = None
metrics_data = {}
cached_df = None
cached_scored_employees = []
# Model input row (dataset columns, before feature engineering) per employee id.
# The simulator edits a copy of it; a committed intervention replaces it.
employee_feature_rows: Dict[str, Dict[str, Any]] = {}

# The API shows CTC as MonthlyIncome * 12 * 40 (see init_service); lever amounts
# in rupees are converted back into dataset MonthlyIncome units with this.
INR_PER_MONTHLY_INCOME_UNIT_PER_YEAR = 12 * 40
OVERTIME_THRESHOLD_HOURS = 20  # above this many hrs/month counts as OverTime = 'Yes'
# A package with no raise or bonus (e.g. an overtime cap) is still costed at this
# administrative allocation, in the simulator and in the intervention log alike.
MIN_PACKAGE_COST_INR = 75000
WORK_DAYS_PER_WEEK = 5


def risk_tier(score_pct: int) -> str:
    if score_pct >= 75:
        return "Critical"
    if score_pct >= 60:
        return "High"
    if score_pct >= 35:
        return "Medium"
    return "Low"


def predict_risk_pct(X_raw: pd.DataFrame) -> np.ndarray:
    """Attrition probability (0-100, rounded) from the champion model for dataset rows."""
    X_proc = preprocessor.transform(add_engineered_features(X_raw))
    if hasattr(model, "predict_proba"):
        probas = model.predict_proba(X_proc)[:, 1]
    elif hasattr(model, "decision_function"):
        probas = 1 / (1 + np.exp(-model.decision_function(X_proc)))
    else:
        probas = model.predict(X_proc)
    return np.rint(np.asarray(probas, dtype=float) * 100).astype(int)

# Realistic Indian name mappings for employees
INDIAN_FIRST_NAMES = [
    "Aarav", "Rohan", "Priya", "Vikram", "Ananya", "Kavita", "Siddharth", "Sneha", 
    "Aditya", "Neha", "Rahul", "Pooja", "Arjun", "Deepa", "Kunal", "Meera",
    "Varun", "Riya", "Nikhil", "Shreya", "Ishaan", "Tanvi", "Amit", "Divya",
    "Gaurav", "Sanya", "Harsh", "Simran", "Manish", "Kritika", "Rajesh", "Swati"
]
INDIAN_LAST_NAMES = [
    "Sharma", "Verma", "Nair", "Malhotra", "Iyer", "Patel", "Mehta", "Joshi",
    "Reddy", "Gupta", "Deshmukh", "Chopra", "Bose", "Kulkarni", "Singhania", "Menon",
    "Kapoor", "Chatterjee", "Bhatia", "Saxena", "Agarwal", "Rao", "Choudhury", "Pillai"
]
AVATARS = [
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80"
]


# Company-wide average risk at startup, before any intervention re-scores an employee.
# The dashboard compares the live average against it.
baseline_avg_risk: Optional[float] = None


def init_service():
    global model, preprocessor, metrics_data, cached_df, cached_scored_employees, baseline_avg_risk
    
    # 1. Load ML Model & Preprocessor
    if os.path.exists(MODEL_PATH) and os.path.exists(PREPROCESSOR_PATH):
        model = joblib.load(MODEL_PATH)
        preprocessor = joblib.load(PREPROCESSOR_PATH)
        print("✓ Loaded Champion ML Model & Preprocessor pipeline.")
    else:
        print("⚠ ML models not found. Running training pipeline...")
        from ml_pipeline import train_and_evaluate_models
        train_and_evaluate_models()
        model = joblib.load(MODEL_PATH)
        preprocessor = joblib.load(PREPROCESSOR_PATH)

    # 2. Load Metrics JSON
    if os.path.exists(METRICS_PATH):
        with open(METRICS_PATH, 'r') as f:
            metrics_data = json.load(f)

    # 3. Load Dataset & Pre-score Employees
    if os.path.exists(DATASET_PATH):
        df = pd.read_csv(DATASET_PATH)
        drop_cols = ['EmployeeCount', 'Over18', 'StandardHours', 'EmployeeNumber']
        existing_drop = [c for c in drop_cols if c in df.columns]
        df_clean = df.drop(columns=existing_drop).copy()
        cached_df = add_engineered_features(df_clean)

        # Compute ML Risk Predictions for each employee
        X_all = df_clean.drop(columns=['Attrition']) if 'Attrition' in df_clean.columns else df_clean.copy()
        risk_scores = predict_risk_pct(X_all)
        feature_records = X_all.to_dict(orient='records')

        # Build Rich Scored Employee Objects with INR conversions
        scored_list = []
        for i, row in df.iterrows():
            score_pct = int(risk_scores[i])
            tier = risk_tier(score_pct)

            # Derive Drivers
            drivers = []
            if row.get('OverTime') == 'Yes':
                drivers.append("High Overtime / Burnout")
            if row.get('YearsSinceLastPromotion', 0) >= 3:
                drivers.append(f"{row.get('YearsSinceLastPromotion')}y Since Last Promotion")
            if row.get('JobSatisfaction', 4) <= 2:
                drivers.append("Low Job Satisfaction")
            if row.get('WorkLifeBalance', 4) <= 2:
                drivers.append("Poor Work-Life Balance")
            if not drivers:
                drivers = ["Stable Tenured Trajectory", "Consistent Recognition"]

            # Realistic Indian Name Assignment
            first = INDIAN_FIRST_NAMES[i % len(INDIAN_FIRST_NAMES)]
            last = INDIAN_LAST_NAMES[(i * 3) % len(INDIAN_LAST_NAMES)]
            full_name = f"{first} {last}"
            avatar = AVATARS[i % len(AVATARS)]

            # Convert MonthlyIncome to Annual CTC in INR (e.g. $5000/mo -> ₹24 LPA)
            monthly_income_usd = row.get('MonthlyIncome', 5000)
            annual_ctc_inr = int(monthly_income_usd * 12 * 40) # benchmark scaling
            
            emp_num = row.get('EmployeeNumber', 1000 + i)
            employee_feature_rows[f"EMP-{emp_num}"] = feature_records[i]
            scored_list.append({
                "id": f"EMP-{emp_num}",
                "name": full_name,
                "role": row.get('JobRole', 'Specialist'),
                "department": row.get('Department', 'Research & Development'),
                "avatar": avatar,
                "tenureYears": float(row.get('YearsAtCompany', 2)),
                "salary": annual_ctc_inr,
                "salaryMarketRatio": round(float(row.get('MonthlyIncome', 5000) / 6500), 2),
                "overtimeHoursMonth": 35 if row.get('OverTime') == 'Yes' else 8,
                "lastPromotionMonths": int(row.get('YearsSinceLastPromotion', 1) * 12),
                "satisfactionScore": float(row.get('JobSatisfaction', 3) * 2.5),
                "performanceRating": float(row.get('PerformanceRating', 3)),
                "riskScore": score_pct,
                "riskTier": tier,
                "primaryDrivers": drivers[:3],
                "notes": f"Employee in {row.get('Department')}. Total career experience: {row.get('TotalWorkingYears', 5)} years, Job Level {row.get('JobLevel', 1)}.",
                "status": "Under Active Review" if tier in ["Critical", "High"] else "Stable"
            })
            
        cached_scored_employees = scored_list
        baseline_avg_risk = sum(e['riskScore'] for e in scored_list) / len(scored_list)
        print(f"✓ Processed & scored {len(cached_scored_employees)} employees with ML model.")

init_service()


# --- REST API Endpoints ---

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "model_active": model is not None, "employees_loaded": len(cached_scored_employees)}


@app.get("/api/model/metrics")
def get_model_metrics():
    """Returns champion ML model performance benchmarks, ROC-AUC, confusion matrix, and feature importances."""
    if metrics_data:
        return metrics_data
    raise HTTPException(status_code=404, detail="Model metrics report not found")


@app.get("/api/kpis")
def get_workforce_kpis():
    """Returns aggregated real-time workforce KPIs calculated from ML predictions."""
    if not cached_scored_employees:
        return {}
        
    total = len(cached_scored_employees)
    high_critical = [e for e in cached_scored_employees if e['riskTier'] in ['Critical', 'High']]
    raw_avg_risk = sum(e['riskScore'] for e in cached_scored_employees) / total
    avg_risk = round(raw_avg_risk, 1)
    # Change since startup, driven only by logged interventions (the dataset has no history).
    rate_change = round(raw_avg_risk - baseline_avg_risk, 2) if baseline_avg_risk is not None else None
    
    # Financial Cost at Risk (~1.5x salary for at-risk employees)
    total_cost_at_risk = sum(int(e['salary'] * 1.5 * (e['riskScore'] / 100)) for e in high_critical)

    # Retention ROI: model-predicted replacement cost avoided across every logged
    # intervention, divided by what those packages cost.
    total_spend = sum(i['costInr'] for i in cached_interventions)
    total_avoided = sum(i.get('savingsInr', 0) for i in cached_interventions)
    roi = f"{total_avoided / total_spend:.1f}x" if total_spend else "n/a"

    return {
        "total_workforce": total,
        "predicted_attrition_rate": f"{avg_risk}%",
        "attrition_rate_change_pts": rate_change,
        "high_risk_headcount": len(high_critical),
        "cost_at_risk_inr": total_cost_at_risk,
        "cost_at_risk_formatted": f"₹{(total_cost_at_risk / 10000000):.2f} Cr",
        "retention_roi_multiplier": roi,
        "intervention_count": len(cached_interventions),
        "protected_savings_inr": total_avoided,
        "protected_savings_formatted": f"₹{(total_avoided / 10000000):.2f} Cr" if total_avoided >= 10000000 else f"₹{(total_avoided / 100000):.1f} Lakhs"
    }


@app.get("/api/departments")
def get_department_breakdown():
    """Returns risk distribution and headcount by department."""
    if not cached_scored_employees:
        return []
        
    dept_map = {}
    for e in cached_scored_employees:
        d = e['department']
        if d not in dept_map:
            dept_map[d] = {"department": d, "headCount": 0, "totalRisk": 0, "highRiskCount": 0, "totalSalary": 0}
        dept_map[d]["headCount"] += 1
        dept_map[d]["totalRisk"] += e['riskScore']
        dept_map[d]["totalSalary"] += e['salary']
        if e['riskTier'] in ['Critical', 'High']:
            dept_map[d]["highRiskCount"] += 1
            
    res = []
    for d, data in dept_map.items():
        count = data["headCount"]
        avg_risk = round(data["totalRisk"] / count, 1)
        res.append({
            "department": d,
            "headCount": count,
            "avgRisk": avg_risk,
            "highRiskCount": data["highRiskCount"],
            "avgSalary": int(data["totalSalary"] / count),
            "attritionForecast": f"{avg_risk}%"
        })
    return res


@app.get("/api/matrix")
def get_talent_matrix(department: Optional[str] = None):
    """
    Computes the 9-Box Talent Retention Matrix:
    Cross-classifies workforce across Performance Rating vs Attrition Flight Risk.
    """
    if not cached_scored_employees:
        raise HTTPException(status_code=503, detail="Employee dataset not loaded yet")

    emps = cached_scored_employees
    if department and department != "All":
        emps = [e for e in emps if e['department'].lower() == department.lower()]

    total = len(emps)
    if total == 0:
        return {"department": department or "All", "totalHeadcount": 0, "urgentHeadcount": 0, "totalCostAtRisk": 0, "totalCostFormatted": "₹0 Cr", "quadrants": []}

    def get_perf_tier(e):
        if e['performanceRating'] >= 4 or (e['performanceRating'] >= 3 and e['satisfactionScore'] >= 7.5):
            return 'High', 'Outstanding / High Potential'
        elif e['satisfactionScore'] >= 5.0:
            return 'Medium', 'Solid Contributor'
        else:
            return 'Low', 'Developing / Disengaged'

    def get_risk_bucket(e):
        if e['riskTier'] in ['Critical', 'High']:
            return 'High', 'Critical / High Risk'
        elif e['riskTier'] == 'Medium':
            return 'Medium', 'Medium Flight Risk'
        else:
            return 'Low', 'Low Risk / Retained'

    QUAD_CONFIG = {
        ("High", "High"): {
            "id": "high_perf_high_risk",
            "row": 0, "col": 2,
            "title": "Critical Stars at Risk",
            "tagline": "Top Performers with Urgent Flight Probability",
            "priority": "Urgent Priority",
            "badgeColor": "critical",
            "strategy": "Immediate compensation calibration (+12%), overtime guardrails, and executive sponsor 1-on-1 check-in."
        },
        ("High", "Medium"): {
            "id": "high_perf_med_risk",
            "row": 0, "col": 1,
            "title": "High Potentials Under Strain",
            "tagline": "Star Contributors Showing Early Burnout Indicators",
            "priority": "High Priority",
            "badgeColor": "warning",
            "strategy": "Workload rebalancing, flexible remote schedule, and fast-track promotion timeline alignment."
        },
        ("High", "Low"): {
            "id": "high_perf_low_risk",
            "row": 0, "col": 0,
            "title": "Star Anchors",
            "tagline": "High Performing, Highly Engaged Core Pillars",
            "priority": "Benchmark Cohort",
            "badgeColor": "success",
            "strategy": "Continuous recognition, leadership development tracks, and mentorship role assignments."
        },
        ("Medium", "High"): {
            "id": "med_perf_high_risk",
            "row": 1, "col": 2,
            "title": "Solid Contributors at Risk",
            "tagline": "Consistent Performers with Flight Risk",
            "priority": "Elevated",
            "badgeColor": "high",
            "strategy": "1-on-1 career trajectory review, market pay parity check, and recognition incentives."
        },
        ("Medium", "Medium"): {
            "id": "med_perf_med_risk",
            "row": 1, "col": 1,
            "title": "Core Steady Workforce",
            "tagline": "Reliable Backbone with Moderate Vulnerability",
            "priority": "Stable Monitoring",
            "badgeColor": "medium",
            "strategy": "Skill-building opportunities, quarterly recognition, and transparent promotion pathways."
        },
        ("Medium", "Low"): {
            "id": "med_perf_low_risk",
            "row": 1, "col": 0,
            "title": "Solid Foundation",
            "tagline": "Dependable Contributors with High Loyalty",
            "priority": "Healthy",
            "badgeColor": "normal",
            "strategy": "Retain via competitive benefits, steady career progression, and positive team culture."
        },
        ("Low", "High"): {
            "id": "low_perf_high_risk",
            "row": 2, "col": 2,
            "title": "Low Engagement Flight Risks",
            "tagline": "Underperforming Personnel Actively Disengaging",
            "priority": "Action Required",
            "badgeColor": "critical",
            "strategy": "Role realignment, targeted performance improvement plan (PIP), or structured transition."
        },
        ("Low", "Medium"): {
            "id": "low_perf_med_risk",
            "row": 2, "col": 1,
            "title": "Disengaged Talent Cohort",
            "tagline": "Developing Contributors Needing Guidance",
            "priority": "Coaching",
            "badgeColor": "warning",
            "strategy": "Manager check-in to diagnose root blockers, training programs, and clear KPI realignment."
        },
        ("Low", "Low"): {
            "id": "low_perf_low_risk",
            "row": 2, "col": 0,
            "title": "Stable Developing Personnel",
            "tagline": "Loyal Employees Needing Capability Building",
            "priority": "Development",
            "badgeColor": "normal",
            "strategy": "Structured upskilling, mentorship pairing, and milestone-based coaching."
        },
    }

    quad_buckets = {}
    for (p, r), cfg in QUAD_CONFIG.items():
        quad_buckets[(p, r)] = []

    for e in emps:
        p_tier, _ = get_perf_tier(e)
        r_tier, _ = get_risk_bucket(e)
        quad_buckets[(p_tier, r_tier)].append(e)

    quadrants = []
    total_cost_at_risk = 0
    urgent_headcount = 0

    for (p, r), cfg in QUAD_CONFIG.items():
        q_emps = quad_buckets[(p, r)]
        q_count = len(q_emps)
        q_pct = round((q_count / total) * 100, 1) if total > 0 else 0
        q_cost = sum(int(e['salary'] * 1.5 * (e['riskScore'] / 100.0)) for e in q_emps)
        q_avg_risk = round(sum(e['riskScore'] for e in q_emps) / q_count, 1) if q_count > 0 else 0
        
        if r == "High":
            total_cost_at_risk += q_cost
        if cfg["id"] == "high_perf_high_risk":
            urgent_headcount = q_count

        q_emps_sorted = sorted(q_emps, key=lambda x: x['riskScore'], reverse=True)

        quadrants.append({
            "id": cfg["id"],
            "row": cfg["row"],
            "col": cfg["col"],
            "performance": p,
            "risk": r,
            "title": cfg["title"],
            "tagline": cfg["tagline"],
            "priority": cfg["priority"],
            "badgeColor": cfg["badgeColor"],
            "strategy": cfg["strategy"],
            "count": q_count,
            "percentage": q_pct,
            "costAtRisk": q_cost,
            "costFormatted": f"₹{(q_cost / 10000000.0):.2f} Cr" if q_cost >= 10000000 else f"₹{(q_cost / 100000.0):.1f} Lakhs",
            "avgRiskScore": q_avg_risk,
            "employees": q_emps_sorted
        })

    quadrants.sort(key=lambda x: (x["row"], x["col"]))

    return {
        "department": department or "All",
        "totalHeadcount": total,
        "urgentHeadcount": urgent_headcount,
        "totalCostAtRisk": total_cost_at_risk,
        "totalCostFormatted": f"₹{(total_cost_at_risk / 10000000.0):.2f} Cr",
        "quadrants": quadrants
    }


@app.get("/api/employees")
def get_employees(
    department: Optional[str] = None,
    riskTier: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = Query(1470, ge=1, le=1470)
):
    """Returns scored employee directory with search and filtering."""
    results = cached_scored_employees
    if department and department != "All":
        results = [e for e in results if e['department'].lower() == department.lower()]
    if riskTier and riskTier != "All":
        results = [e for e in results if e['riskTier'].lower() == riskTier.lower()]
    if search:
        s = search.lower()
        results = [e for e in results if s in e['name'].lower() or s in e['role'].lower() or s in e['id'].lower()]
        
    return {
        "total": len(results),
        "data": results[:limit]
    }


@app.get("/api/alerts")
def get_risk_anomaly_alerts():
    """
    Live Risk Anomaly & Notification Center:
    Detects critical turnover anomalies, department burnout spikes, 
    compensation disparities, and career stagnation across active workforce.
    """
    if not cached_scored_employees:
        raise HTTPException(status_code=503, detail="Employee dataset not loaded yet")

    alerts = []
    
    # 1. Critical Flight Risk Anomaly
    critical_emps = [e for e in cached_scored_employees if e['riskTier'] == 'Critical']
    for i, emp in enumerate(critical_emps[:3]):
        alerts.append({
            "id": f"alert-flight-{emp['id']}",
            "category": "Flight Risk",
            "severity": "critical",
            "title": f"Critical Flight Risk Alert: {emp['name']}",
            "message": f"{emp['role']}, {emp['department']}. Predicted {emp['riskScore']}% risk of leaving, mainly from {' and '.join(d.lower() for d in emp['primaryDrivers'][:2])}.",
            "timestamp": f"{15 * (i + 1)}m ago",
            "employeeId": emp['id'],
            "employeeName": emp['name'],
            "department": emp['department'],
            "riskScore": emp['riskScore'],
            "read": False
        })

    # 2. Department Burnout Spikes
    for dept_name in ["Sales", "Research & Development"]:
        dept_emps = [e for e in cached_scored_employees if e['department'].lower() == dept_name.lower()]
        ot_count = sum(1 for e in dept_emps if e['overtimeHoursMonth'] > 20)
        ot_pct = round((ot_count / len(dept_emps)) * 100) if dept_emps else 0
        if ot_pct >= 20:
            alerts.append({
                "id": f"alert-burnout-{dept_name.lower()[:3]}",
                "category": "Burnout",
                "severity": "warning",
                "title": f"Department Burnout Anomaly: {dept_name}",
                "message": f"{ot_pct}% of {dept_name} staff ({ot_count} employees) log >20 hrs of monthly overtime, accelerating turnover velocity.",
                "timestamp": "2h ago" if dept_name == "Sales" else "4h ago",
                "department": dept_name,
                "read": False
            })

    # 3. Compensation Disparity Alerts
    low_comp_emps = [e for e in cached_scored_employees if e['riskTier'] in ['Critical', 'High'] and e['salaryMarketRatio'] <= 0.75]
    for i, emp in enumerate(low_comp_emps[:2]):
        alerts.append({
            "id": f"alert-comp-{emp['id']}",
            "category": "Compensation",
            "severity": "high",
            "title": f"Compensation Lag Disparity: {emp['name']}",
            "message": f"{emp['name']} ({emp['role']}) is compensated at {emp['salaryMarketRatio']}x of market benchmark with an elevated {emp['riskScore']}% flight risk.",
            "timestamp": "5h ago",
            "employeeId": emp['id'],
            "employeeName": emp['name'],
            "department": emp['department'],
            "riskScore": emp['riskScore'],
            "read": False
        })

    # 4. Promotion Stagnation Alerts
    promo_lag_emps = [e for e in cached_scored_employees if e['riskTier'] in ['Critical', 'High'] and e['lastPromotionMonths'] >= 48]
    for i, emp in enumerate(promo_lag_emps[:2]):
        alerts.append({
            "id": f"alert-stagnation-{emp['id']}",
            "category": "Stagnation",
            "severity": "warning",
            "title": f"Promotion Stagnation Alert: {emp['name']}",
            "message": f"{emp['name']} has elapsed {emp['lastPromotionMonths']} months (4+ years) without a title promotion milestone. IDP review recommended.",
            "timestamp": "Yesterday",
            "employeeId": emp['id'],
            "employeeName": emp['name'],
            "department": emp['department'],
            "riskScore": emp['riskScore'],
            "read": False
        })

    # 5. Mitigation Milestone Notifications
    approved = next((i for i in cached_interventions if i['status'] == "Approved"), None)
    if approved:
        alerts.append({
            "id": f"alert-milestone-{approved['id']}",
            "category": "Milestones",
            "severity": "success",
            "title": "Intervention Approved",
            "message": f"Retention package for {approved['name']} ({approved['action']}) successfully logged. "
                       f"Predicted risk reduced by {approved['riskBefore'] - approved['riskAfter']} points.",
            "timestamp": approved['date'],
            "department": approved['department'],
            "read": False
        })

    return {
        "total": len(alerts),
        "unreadCount": sum(1 for a in alerts if not a.get("read", False)),
        "alerts": alerts
    }


class SimulationRequest(BaseModel):
    employee_id: str
    salary_delta_pct: float = Field(0.0, ge=0)  # raises only; pay cuts are not a retention lever
    overtime_hours: float = 20.0
    remote_days: int = 3
    promotion_fast_track: bool = False
    bonus_inr: float = 0.0


def apply_levers(row: Dict[str, Any], req) -> Tuple[Dict[str, Any], Dict[str, Dict[str, Any]]]:
    """Translate retention levers into changes to the employee's model input row.

    Returns the edited row and {feature: {"from", "to"}} for each changed input.
    The dataset has no remote-work column, so remote days act through commute:
    DistanceFromHome is scaled by the share of the week still spent in the office.
    """
    new = dict(row)
    if 'MonthlyIncome' in new:
        income = float(new['MonthlyIncome']) * (1 + req.salary_delta_pct / 100.0)
        income += req.bonus_inr / INR_PER_MONTHLY_INCOME_UNIT_PER_YEAR
        new['MonthlyIncome'] = max(0.0, income)
    if 'OverTime' in new:
        new['OverTime'] = 'Yes' if req.overtime_hours > OVERTIME_THRESHOLD_HOURS else 'No'
    if req.promotion_fast_track and 'YearsSinceLastPromotion' in new:
        new['YearsSinceLastPromotion'] = 0
    if 'DistanceFromHome' in new:
        remote = min(max(req.remote_days, 0), WORK_DAYS_PER_WEEK)
        new['DistanceFromHome'] = float(new['DistanceFromHome']) * (WORK_DAYS_PER_WEEK - remote) / WORK_DAYS_PER_WEEK

    changed = {}
    for k in new:
        before, after = row[k], new[k]
        if isinstance(before, (int, float, np.integer, np.floating)):
            if abs(float(after) - float(before)) > 1e-9:
                changed[k] = {"from": round(float(before), 2), "to": round(float(after), 2)}
        elif after != before:
            changed[k] = {"from": before, "to": after}
    return new, changed


def package_cost_inr(emp: Dict[str, Any], req) -> int:
    """Annual cost of a retention package: raise plus bonus, or the minimum allocation if that is not positive."""
    cost = int(emp['salary'] * (req.salary_delta_pct / 100.0) + req.bonus_inr)
    return cost if cost > 0 else MIN_PACKAGE_COST_INR


def simulate_with_model(emp_id: str, req) -> Dict[str, Any]:
    """Score the employee's current row and the lever-adjusted row with the champion model."""
    row = employee_feature_rows[emp_id]
    new_row, changed = apply_levers(row, req)
    base_score, simulated_score = (int(s) for s in predict_risk_pct(pd.DataFrame([row, new_row])))
    return {"base": base_score, "simulated": simulated_score, "new_row": new_row, "changed": changed}


def cohort_lever_effects(emps: List[Dict[str, Any]], **levers) -> Optional[Dict[str, Any]]:
    """Model-measured effect of one lever setting on a group of employees.

    Every lever not given is held at the employee's current state, so the result
    isolates the levers passed in. Returns per-employee risk changes (simulated
    minus current, in points; negative = lower risk) alongside the employees, or
    None if the group is empty.
    """
    pairs = []
    for e in emps:
        row = employee_feature_rows.get(e['id'])
        if row is None:
            continue
        current = dict(salary_delta_pct=0.0, bonus_inr=0.0, promotion_fast_track=False, remote_days=0,
                       overtime_hours=35.0 if row.get('OverTime') == 'Yes' else 8.0)
        req = SimulationRequest(employee_id=e['id'], **{**current, **levers})
        pairs.append((e, row, apply_levers(row, req)[0]))
    if not pairs:
        return None
    scores = predict_risk_pct(pd.DataFrame([p[1] for p in pairs] + [p[2] for p in pairs]))
    n = len(pairs)
    return {"employees": [p[0] for p in pairs], "deltas": (scores[n:] - scores[:n]).tolist()}


def avg_effect(effects: Optional[Dict[str, Any]]) -> Optional[float]:
    if not effects:
        return None
    return round(float(np.mean(effects["deltas"])), 1)


def describe_effect(avg: Optional[float]) -> str:
    """Plain wording for an average risk change in points."""
    if avg is None:
        return "has no employees to measure in this group"
    if avg < 0:
        return f"lowers average risk by **{abs(avg)} points**"
    if avg == 0:
        return "does **not change** average risk"
    return f"**raises** average risk by {avg} points"


def effect_label(avg: Optional[float]) -> str:
    return "n/a" if avg is None else f"{avg:+.1f} pts"


@app.post("/api/predict/simulate")
def simulate_retention_intervention(req: SimulationRequest):
    """Live inference endpoint: re-scores the employee with the champion model after applying retention levers."""
    emp = next((e for e in cached_scored_employees if e['id'] == req.employee_id), None)
    if not emp or emp['id'] not in employee_feature_rows:
        raise HTTPException(status_code=404, detail="Employee not found")

    sim = simulate_with_model(emp['id'], req)
    base_score = sim["base"]
    simulated_score = sim["simulated"]
    tier = risk_tier(simulated_score)

    replacement_cost = int(emp['salary'] * 1.5)
    delta_risk = max(0, base_score - simulated_score)
    cost_savings = int(replacement_cost * (delta_risk / 100.0))
    package_cost = package_cost_inr(emp, req)
    risk_adjusted_roi = round(cost_savings / package_cost, 1)
    gross_roi = round(replacement_cost / package_cost, 1)

    return {
        "employee_id": req.employee_id,
        "base_risk_score": base_score,
        "simulated_risk_score": simulated_score,
        "simulated_risk_tier": tier,
        "risk_reduced_points": delta_risk,
        "full_replacement_cost_inr": replacement_cost,
        "replacement_cost_avoided_inr": cost_savings,
        "package_cost_inr": package_cost,
        "roi_multiplier": f"{risk_adjusted_roi}x",
        "gross_roi_multiplier": f"{gross_roi}x",
        "model": metrics_data.get("active_model", "champion model"),
        "model_inputs_changed": sim["changed"]
    }


# In-Memory Intervention Commitments & Audit Store (seeded at the end of this module)
cached_interventions: List[Dict[str, Any]] = []


class CommitInterventionRequest(BaseModel):
    employee_id: str
    salary_delta_pct: float = Field(0.0, ge=0)  # raises only; pay cuts are not a retention lever
    overtime_hours: float = 20.0
    remote_days: int = 3
    promotion_fast_track: bool = False
    bonus_inr: float = 0.0
    action_summary: Optional[str] = None
    manager_notes: Optional[str] = None
    status: Optional[str] = "Approved"


@app.get("/api/interventions")
def get_interventions():
    """Returns list of committed retention interventions and audit logs."""
    total_spend = sum(i.get('costInr', 0) for i in cached_interventions)
    avg_risk_reduction = round(
        sum(i.get('riskBefore', 0) - i.get('riskAfter', 0) for i in cached_interventions) / len(cached_interventions), 1
    ) if cached_interventions else 0

    return {
        "total": len(cached_interventions),
        "totalSpendInr": total_spend,
        "totalSpendFormatted": f"₹{(total_spend / 100000.0):.1f} Lakhs",
        "avgRiskReduction": f"-{avg_risk_reduction}%",
        "interventions": cached_interventions
    }


def record_intervention(emp: Dict[str, Any], req: "CommitInterventionRequest", date: str = "Just now") -> Dict[str, Any]:
    """Score a retention package with the champion model, log it, and put it into effect."""
    sim = simulate_with_model(emp['id'], req)
    base_score = sim["base"]
    simulated_score = sim["simulated"]

    total_cost = package_cost_inr(emp, req)

    actions = []
    if req.salary_delta_pct > 0:
        actions.append(f"+{int(req.salary_delta_pct)}% Merit Raise")
    if req.overtime_hours < emp['overtimeHoursMonth']:
        actions.append(f"OT Capped @ {int(req.overtime_hours)}h")
    if req.remote_days > 2:
        actions.append(f"{req.remote_days} Remote Days")
    if req.promotion_fast_track:
        actions.append("Fast-Track Title Advancement")
    if req.bonus_inr > 0:
        actions.append(f"₹{(req.bonus_inr/100000.0):.1f}L Bonus")

    action_summary = req.action_summary or (", ".join(actions) if actions else "Custom Retention Policy")

    replacement_cost = int(emp['salary'] * 1.5)
    delta_risk = max(0, base_score - simulated_score)
    expected_savings = int(replacement_cost * (delta_risk / 100.0))
    computed_roi = round(expected_savings / total_cost, 1)
    gross_roi = round(replacement_cost / total_cost, 1)

    record = {
        "id": f"INT-{100 + len(cached_interventions) + 1}",
        "empId": emp['id'],
        "name": emp['name'],
        "department": emp['department'],
        "role": emp['role'],
        "action": action_summary,
        "costInr": total_cost,
        "savingsInr": expected_savings,
        "riskBefore": base_score,
        "riskAfter": simulated_score,
        "date": date,
        "status": req.status or "Approved",
        "roiMultiplier": f"{computed_roi}x",
        "grossRoiMultiplier": f"{gross_roi}x",
        "notes": req.manager_notes or f"Executive intervention submitted. Predicted flight risk dropped from {base_score}% to {simulated_score}%."
    }

    cached_interventions.insert(0, record)
    # The levers are now in effect: later simulations start from the adjusted row.
    employee_feature_rows[emp['id']] = sim["new_row"]
    emp['status'] = "Mitigation Active"
    emp['riskScore'] = simulated_score
    emp['riskTier'] = risk_tier(simulated_score)
    return record


@app.post("/api/interventions/commit")
def commit_intervention(req: CommitInterventionRequest):
    """Commits a simulated retention package into the live audit log."""
    emp = next((e for e in cached_scored_employees if e['id'] == req.employee_id), None)
    if not emp or emp['id'] not in employee_feature_rows:
        raise HTTPException(status_code=404, detail="Employee not found")

    record = record_intervention(emp, req)
    return {
        "status": "success",
        "message": f"Retention package successfully committed for {emp['name']}.",
        "intervention": record
    }


class ScheduleMeetingRequest(BaseModel):
    employee_id: str
    meeting_type: str = "1-on-1 Retention Check-in"
    meeting_date: str = "Tomorrow at 10:30 AM"
    duration_minutes: int = 30
    talking_points: Optional[List[str]] = None


@app.post("/api/workflow/schedule-meeting")
def schedule_retention_meeting(req: ScheduleMeetingRequest):
    """Simulates calendar sync and generates talking points for manager check-in."""
    emp = next((e for e in cached_scored_employees if e['id'] == req.employee_id), None)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    default_talking_points = [
        f"Discuss workload and monthly overtime ({emp['overtimeHoursMonth']} hrs logged).",
        f"Review compensation parity vs benchmark (Current: {emp['salaryMarketRatio']}x market).",
        f"Address career progression trajectory ({emp['lastPromotionMonths']}m since last title milestone).",
        "Align on quarterly Individual Development Plan (IDP) goals."
    ]

    return {
        "status": "confirmed",
        "calendarEventId": f"CAL-RET-{emp['id']}-{int(pd.Timestamp.now().timestamp())}",
        "meetingType": req.meeting_type,
        "scheduledTime": req.meeting_date,
        "duration": f"{req.duration_minutes} mins",
        "employee": {
            "id": emp['id'],
            "name": emp['name'],
            "role": emp['role'],
            "department": emp['department']
        },
        "agenda": req.talking_points or default_talking_points,
        "confirmationMessage": f"Calendar invitation dispatched for {emp['name']}'s 1-on-1 retention review."
    }


@app.get("/api/workflow/talking-points/{employee_id}")
def get_manager_talking_points(employee_id: str):
    """Generates a structured manager discussion guide and retention talking points."""
    emp = next((e for e in cached_scored_employees if e['id'].lower() == employee_id.lower()), None)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    replacement_cost = int(emp['salary'] * 1.5)
    
    return {
        "employee": {
            "id": emp['id'],
            "name": emp['name'],
            "role": emp['role'],
            "department": emp['department'],
            "avatar": emp['avatar'],
            "riskScore": emp['riskScore'],
            "riskTier": emp['riskTier'],
            "salaryFormatted": f"₹{(emp['salary']/100000.0):.1f} LPA",
            "marketRatio": f"{emp['salaryMarketRatio']}x",
            "overtime": f"{emp['overtimeHoursMonth']} hrs/mo",
            "promotionLag": f"{emp['lastPromotionMonths']} months"
        },
        "estimatedCostAtRisk": f"₹{(replacement_cost/100000.0):.1f} Lakhs",
        "primaryBlockers": emp['primaryDrivers'],
        "discussionPhases": [
            {
                "phase": "1. Rapport & Psychological Safety (0-8 mins)",
                "goal": "Establish a supportive climate without leading with attrition alarmism.",
                "samplePrompts": [
                    "How has your energy and workload felt over the past couple of sprints?",
                    "What parts of your current projects are giving you the most momentum vs draining you?"
                ]
            },
            {
                "phase": "2. Root Cause Diagnostics (8-18 mins)",
                "goal": "Validate ML-identified risk factors.",
                "samplePrompts": [
                    f"I noticed we've been running high on extra hours ({emp['overtimeHoursMonth']}h/mo). How can we reprioritize deliverables to give you breathing room?",
                    f"It's been {emp['lastPromotionMonths']} months since your last role milestone. Where do you see your scope expanding next?"
                ]
            },
            {
                "phase": "3. Collaborative Solutioning & Commitments (18-30 mins)",
                "goal": "Co-create actionable retention levers.",
                "samplePrompts": [
                    "We are reviewing off-cycle compensation calibrations—what does competitive recognition look like for you?",
                    "Let's establish a fast-track review milestone for the upcoming quarterly cycle."
                ]
            }
        ],
        "recommendedLevers": [
            f"Propose a +{10 if emp['riskScore'] > 70 else 6}% salary benchmark correction",
            f"Cap monthly overtime to ≤12 hours immediately",
            "Schedule follow-up milestone check-in in 30 days"
        ]
    }



class CopilotRequest(BaseModel):
    query: str
    context_employee_id: Optional[str] = None
    role: Optional[str] = "HR Executive"


def who(emp: Dict[str, Any]) -> str:
    """Name plus ID for follow-up prompts: names repeat in the dataset, IDs don't."""
    return f"{emp['name']} ({emp['id']})"


@app.post("/api/copilot/query")
def copilot_query(req: CopilotRequest):
    """
    Intelligent AI Retention Copilot:
    Analyzes natural language queries across the active 1,470 employee dataset, 
    diagnosing retention risks, department spikes, individual dossiers, and strategic playbooks.
    """
    q = (req.query or "").strip().lower()
    if not q:
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    if not cached_scored_employees:
        raise HTTPException(status_code=503, detail="Employee dataset not loaded yet")

    total = len(cached_scored_employees)
    critical_emps = [e for e in cached_scored_employees if e['riskTier'] == 'Critical']
    high_emps = [e for e in cached_scored_employees if e['riskTier'] == 'High']
    at_risk = critical_emps + high_emps
    avg_risk = round(sum(e['riskScore'] for e in cached_scored_employees) / total, 1)

    # 1. Match specific employee (by ID or full/partial name or context)
    matched_emp = None
    if req.context_employee_id:
        matched_emp = next((e for e in cached_scored_employees if e['id'].lower() == req.context_employee_id.lower()), None)
    
    if not matched_emp:
        # An EMP ID must match as a whole token ("emp-1" must not match inside "emp-1939"),
        # and IDs are checked across everyone before any name is.
        for token in re.findall(r'\bemp-\d+\b', q):
            matched_emp = next((e for e in cached_scored_employees if e['id'].lower() == token), None)
            if matched_emp:
                break
    if not matched_emp:
        for e in cached_scored_employees:
            if e['name'].lower() in q:
                matched_emp = e
                break

    if not matched_emp:
        # Check first name or last name match
        words = [w for w in q.replace('?', '').replace('!', '').replace(',', '').split() if len(w) >= 3 and w not in ['for', 'the', 'and', 'plan', 'with', 'about', 'who', 'why', 'what', 'how', 'show', 'tell', 'draft']]
        for w in words:
            for e in cached_scored_employees:
                first_name = e['name'].split()[0].lower()
                last_name = e['name'].split()[-1].lower() if len(e['name'].split()) > 1 else ""
                if w == first_name or w == last_name:
                    matched_emp = e
                    break
            if matched_emp:
                break

    # Scenario A: Employee Specific Dossier / Retention Plan
    if matched_emp and any(k in q for k in ['plan', 'retain', '1-on-1', 'talking point', 'dossier', 'emp-', 'salary', 'risk', 'why', 'who', 'about']) or (matched_emp and len(q.split()) <= 4):
        emp = matched_emp
        drivers_str = ", ".join(emp['primaryDrivers'])
        replacement_cost = int(emp['salary'] * 1.5)
        cost_formatted = f"₹{(replacement_cost / 100000):.1f} Lakhs"

        answer = (
            f"### Diagnostic & Retention Blueprint for **{emp['name']}** ({emp['id']})\n\n"
            f"**Current Status:** {emp['role']} in **{emp['department']}** | Risk Score: **{emp['riskScore']}% ({emp['riskTier']})**\n\n"
            f"#### Key Risk Drivers Identified:\n"
            + "".join([f"- **{d}**: Impacting engagement and flight probability.\n" for d in emp['primaryDrivers']]) +
            f"\n#### Prescriptive 1-on-1 Action Plan:\n"
            f"1. **Compensation Alignment:** Evaluate a **+{10 if emp['riskScore'] > 75 else 6}% merit increment** to bring salary closer to benchmark (Current Market Ratio: {emp['salaryMarketRatio']}x).\n"
            f"2. **Workload & Burnout Relief:** {'Cap monthly overtime to under 15 hours.' if emp['overtimeHoursMonth'] > 20 else 'Introduce 1 additional remote day weekly.'}\n"
            f"3. **Career Trajectory Check-in:** Schedule a dedicated growth discussion addressing the {emp['lastPromotionMonths']} months since last title milestone.\n\n"
            f"**Estimated Replacement Cost at Risk:** {cost_formatted}"
        )

        return {
            "query": req.query,
            "intent": "employee_plan",
            "headline": f"Retention Strategy for {emp['name']} ({emp['riskTier']} Risk)",
            "answer": answer,
            "metrics": [
                {"label": "Risk Score", "value": f"{emp['riskScore']}%", "badge": "Critical" if emp['riskScore'] >= 75 else "High" if emp['riskScore'] >= 60 else "Normal"},
                {"label": "Tenure", "value": f"{emp['tenureYears']} Years", "badge": "Info"},
                {"label": "Replacement Cost", "value": cost_formatted, "badge": "Warning"},
                {"label": "Overtime", "value": f"{emp['overtimeHoursMonth']} hrs/mo", "badge": "Critical" if emp['overtimeHoursMonth'] > 25 else "Normal"}
            ],
            "employees": [emp],
            "recommendations": [
                f"Schedule 1-on-1 retention discussion with {emp['name']}'s manager",
                f"Test salary & overtime levers on their People profile",
                f"Fast-track review for promotion lag ({emp['lastPromotionMonths']}m elapsed)"
            ],
            "suggestedPrompts": [
                "What levers have the biggest retention ROI?",
                f"Show other high risk employees in {emp['department']}",
                "What is our company-wide turnover cost?"
            ]
        }

    # Scenario B: Department-Specific Inquiry (Sales, R&D, HR)
    depts = ["sales", "research & development", "r&d", "human resources", "hr"]
    matched_dept = None
    for d in depts:
        if d in q:
            if d in ["r&d", "research & development"]:
                matched_dept = "Research & Development"
            elif d in ["sales"]:
                matched_dept = "Sales"
            elif d in ["hr", "human resources"]:
                matched_dept = "Human Resources"
            break

    if matched_dept:
        dept_emps = [e for e in cached_scored_employees if e['department'].lower() == matched_dept.lower()]
        dept_critical = [e for e in dept_emps if e['riskTier'] in ['Critical', 'High']]
        dept_avg_risk = round(sum(e['riskScore'] for e in dept_emps) / len(dept_emps), 1)
        overtime_count = sum(1 for e in dept_emps if e['overtimeHoursMonth'] > 20)
        promo_lag_count = sum(1 for e in dept_emps if e['lastPromotionMonths'] >= 36)

        answer = (
            f"### Department Deep-Dive: **{matched_dept}**\n\n"
            f"**Department Summary:** {len(dept_emps)} Total Employees | **{len(dept_critical)} At-Risk ({round((len(dept_critical)/len(dept_emps))*100, 1)}%)** | Avg Risk: **{dept_avg_risk}%**\n\n"
            f"#### Primary Departmental Stressors:\n"
            f"- **Overtime & Workload Strain:** {overtime_count} team members ({round(overtime_count/len(dept_emps)*100)}%) log >20 hrs of monthly overtime.\n"
            f"- **Promotion Bottleneck:** {promo_lag_count} team members have waited ≥3 years for their last promotion.\n"
            f"- **Key Flight Risks:** The top 3 individuals at immediate flight risk are {', '.join([e['name'] for e in dept_critical[:3]])}.\n\n"
            f"#### Prescriptive Departmental Recommendations:\n"
            f"1. Implement a departmental overtime cap to mitigate burnout velocity.\n"
            f"2. Conduct an off-cycle merit & leveling audit for mid-level roles.\n"
            f"3. Fast-track leadership check-ins for the top {min(5, len(dept_critical))} critical talent profiles."
        )

        return {
            "query": req.query,
            "intent": "department_analysis",
            "headline": f"{matched_dept} Retention & Burnout Diagnostic",
            "answer": answer,
            "metrics": [
                {"label": "Headcount", "value": f"{len(dept_emps)} Staff", "badge": "Info"},
                {"label": "Average Risk", "value": f"{dept_avg_risk}%", "badge": "Critical" if dept_avg_risk > 30 else "Normal"},
                {"label": "High-Risk Headcount", "value": f"{len(dept_critical)} People", "badge": "Warning"},
                {"label": "Burnout Ratio", "value": f"{round(overtime_count/len(dept_emps)*100)}%", "badge": "Critical"}
            ],
            "employees": dept_critical[:5],
            "recommendations": [
                f"Review {matched_dept} overtime policies immediately",
                f"Initiate retention reviews for top {len(dept_critical[:3])} flight risks",
                "Allocate Q3 retention bonus budget for critical contributors"
            ],
            "suggestedPrompts": [
                f"Show top 5 flight risks in {matched_dept}",
                f"Draft retention plan for {who(dept_critical[0])}" if dept_critical else "Show top 5 flight risks across all departments",
                "Who is at risk due to overtime and burnout?"
            ]
        }

    # Scenario C: Burnout / Overtime / Promotion Lag Driver Query
    if any(k in q for k in ['overtime', 'burnout', 'work-life', 'work life', 'hours', 'strain']):
        ot_risks = [e for e in at_risk if e['overtimeHoursMonth'] > 20]
        ot_risks.sort(key=lambda x: x['riskScore'], reverse=True)
        ot_cap_effect = avg_effect(cohort_lever_effects(ot_risks, overtime_hours=10))
        remote_effect = avg_effect(cohort_lever_effects(ot_risks, remote_days=2))
        avg_ot = round(sum(e['overtimeHoursMonth'] for e in ot_risks) / len(ot_risks)) if ot_risks else 0

        answer = (
            f"### Burnout & Overtime Risk Analysis\n\n"
            f"Identified **{len(ot_risks)} high-risk employees** currently logging excessive monthly overtime (>20 hrs/mo).\n\n"
            f"#### Most Vulnerable Personnel:\n"
            + "".join([f"- **{e['name']}** ({e['role']}, {e['department']}) – Risk: **{e['riskScore']}%**, {e['overtimeHoursMonth']} hrs overtime.\n" for e in ot_risks[:4]]) +
            f"\n#### Recommended Interventions:\n"
            f"1. Cap overtime hours to ≤12 hrs/month per employee.\n"
            f"2. Add 2 hybrid/remote flex days per week to restore work-life balance.\n"
            f"3. Re-scored with the champion model, cutting overtime to 10 hrs {describe_effect(ot_cap_effect)} "
            f"across this cohort; 2 remote days on their own {describe_effect(remote_effect)}."
        )

        return {
            "query": req.query,
            "intent": "driver_analysis",
            "headline": "Workforce Burnout & Overtime Diagnostic",
            "answer": answer,
            "metrics": [
                {"label": "Vulnerable Headcount", "value": f"{len(ot_risks)} Staff", "badge": "Critical"},
                {"label": "Avg Overtime", "value": f"{avg_ot} hrs/mo", "badge": "Warning"},
                {"label": "Overtime Cap Effect", "value": effect_label(ot_cap_effect), "badge": "Success"}
            ],
            "employees": ot_risks[:5],
            "recommendations": [
                "Implement weekly overtime guardrails",
                "Deploy hybrid remote schedule across stressed teams",
                "Trigger manager 1-on-1 check-ins for top 5 overworked employees"
            ],
            "suggestedPrompts": [
                f"Draft retention plan for {who(ot_risks[0])}" if ot_risks else "Show top 5 flight risks across all departments",
                "Who is at risk due to promotion lag?",
                "What is our total cost at risk?"
            ]
        }

    # Scenario D: Promotion Lag / Career Stagnation
    if any(k in q for k in ['promotion', 'stagnant', 'tenure', 'lag', 'career growth']):
        promo_risks = [e for e in at_risk if e['lastPromotionMonths'] >= 36]
        promo_risks.sort(key=lambda x: x['riskScore'], reverse=True)
        promo_effect = avg_effect(cohort_lever_effects(promo_risks, promotion_fast_track=True))
        avg_lag = round(sum(e['lastPromotionMonths'] for e in promo_risks) / len(promo_risks)) if promo_risks else 0

        answer = (
            f"### Promotion Lag & Career Progression Bottleneck\n\n"
            f"Found **{len(promo_risks)} key employees** who have gone **≥3 years without a title advancement or promotion** while exhibiting elevated flight risk.\n\n"
            f"#### Top Personnel Affected:\n"
            + "".join([f"- **{e['name']}** ({e['role']}) – **{e['lastPromotionMonths']} months** since last promotion (Risk: **{e['riskScore']}%**).\n" for e in promo_risks[:4]]) +
            f"\n#### Recommended Actions:\n"
            f"1. Conduct fast-track promotion eligibility reviews during the upcoming quarterly cycle.\n"
            f"2. Re-scored with the champion model, a fast-track promotion on its own {describe_effect(promo_effect)} "
            f"for this group. Pair it with workload and compensation levers on each person's profile in People."
        )

        return {
            "query": req.query,
            "intent": "driver_analysis",
            "headline": "Promotion Lag & Career Progression Report",
            "answer": answer,
            "metrics": [
                {"label": "Stagnant Headcount", "value": f"{len(promo_risks)} Staff", "badge": "Warning"},
                {"label": "Avg Lag Time", "value": f"{avg_lag} Months", "badge": "Critical"},
                {"label": "Promotion Effect", "value": effect_label(promo_effect), "badge": "Success"}
            ],
            "employees": promo_risks[:5],
            "recommendations": [
                "Fast-track title review for employees with ≥3 years lag",
                "Align with team leads on Individual Development Plans (IDPs)"
            ],
            "suggestedPrompts": [
                f"Draft retention plan for {who(promo_risks[0])}" if promo_risks else "Show top 5 flight risks across all departments",
                "Show high risk employees in Sales",
                "What levers have the biggest retention ROI?"
            ]
        }

    # Scenario E: Top Flight Risks / Critical Talent Scan
    # Money questions ("cost at risk") belong to the executive summary below, not the top-5 list.
    is_cost_question = any(k in q for k in ['cost', 'financial', 'money', 'spend', 'budget', 'crore', '₹'])
    if not is_cost_question and any(k in q for k in ['top', 'critical', 'high risk', 'flight risk', 'who is leaving', 'leaving', 'at risk', 'highest']):
        top_risks = sorted(cached_scored_employees, key=lambda x: x['riskScore'], reverse=True)[:5]
        
        answer = (
            f"### Top 5 Flight-Risk Employees Identified by AI\n\n"
            f"The soft-voting ensemble ML model has isolated the highest-priority workforce flight risks requiring urgent HR attention:\n\n"
            + "".join([f"1. **{e['name']}** ({e['role']}, {e['department']}) – Risk: **{e['riskScore']}% ({e['riskTier']})** | Primary: *{e['primaryDrivers'][0]}*\n" for e in top_risks]) +
            f"\n#### Immediate Next Steps:\n"
            f"- Open each profile in **People** and test a retention plan.\n"
            f"- Apply targeted retention levers (merit raise + overtime reduction) to protect institutional knowledge."
        )

        return {
            "query": req.query,
            "intent": "flight_risk_scan",
            "headline": "Highest Flight-Risk Employees (Company-Wide)",
            "answer": answer,
            "metrics": [
                {"label": "Critical Staff", "value": f"{len(critical_emps)} People", "badge": "Critical"},
                {"label": "High Risk Staff", "value": f"{len(high_emps)} People", "badge": "Warning"},
                {"label": "Total At-Risk", "value": f"{len(at_risk)} ({round(len(at_risk)/total*100)}%)", "badge": "Critical"}
            ],
            "employees": top_risks,
            "recommendations": [
                "Prioritize executive retention check-ins for top 5 risks",
                "Test pay rises on their People profiles",
                "Review team workload distribution"
            ],
            "suggestedPrompts": [
                f"Draft retention plan for {who(top_risks[0])}",
                "Why is R&D having high burnout?",
                "What is our total financial cost at risk?"
            ]
        }

    # Scenario F: General Executive Summary / Default Reasoning
    cost_cr = sum(int(e['salary'] * 1.5 * (e['riskScore'] / 100)) for e in at_risk) / 10000000.0

    # Lever effects measured with the champion model on the at-risk cohorts they target.
    below_market = [e for e in at_risk if e['salaryMarketRatio'] < 1.0]
    overworked = [e for e in at_risk if e['overtimeHoursMonth'] > OVERTIME_THRESHOLD_HOURS]
    stagnant = [e for e in at_risk if e['lastPromotionMonths'] >= 36]
    merit = cohort_lever_effects(below_market, salary_delta_pct=10)
    merit_effect = avg_effect(merit)
    if merit:
        # Same ROI formula as the retention-plan simulator: replacement cost avoided / raise cost.
        avoided = sum(e['salary'] * 1.5 * max(0, -d) / 100.0 for e, d in zip(merit["employees"], merit["deltas"]))
        raise_cost = sum(e['salary'] * 0.10 for e in merit["employees"])
        merit_roi = f"{avoided / raise_cost:.1f}x" if raise_cost else "n/a"
    else:
        merit_roi = "n/a"
    ot_effect = avg_effect(cohort_lever_effects(overworked, overtime_hours=15))
    promo_effect = avg_effect(cohort_lever_effects(stagnant, promotion_fast_track=True))

    levers = [
        (ot_effect, f"**Overtime Guardrails:** Capping monthly overtime at 15 hours {describe_effect(ot_effect)} "
                    f"for the {len(overworked)} at-risk employees working overtime."),
        (promo_effect, f"**Promotion Velocity:** A fast-track promotion {describe_effect(promo_effect)} "
                       f"for the {len(stagnant)} at-risk employees waiting 3+ years."),
        (merit_effect, f"**Targeted Merit Adjustments:** A 10% raise {describe_effect(merit_effect)} "
                       f"for the {len(below_market)} at-risk employees paid below market, a **{merit_roi} risk-adjusted ROI**."),
    ]
    levers.sort(key=lambda lv: lv[0] if lv[0] is not None else float('inf'))
    lever_lines = "".join(f"{i}. {text}\n" for i, (_, text) in enumerate(levers, 1))

    answer = (
        f"### Executive Workforce Retention Intelligence\n\n"
        f"**RetentionAI Champion Model Diagnostics:**\n"
        f"- **Workforce Size:** {total:,} employees across Sales, R&D, and HR.\n"
        f"- **Predicted Attrition Rate:** **{avg_risk}%** company-wide baseline.\n"
        f"- **Critical & High Flight Risks:** **{len(at_risk)} employees** ({round(len(at_risk)/total*100, 1)}% of workforce).\n"
        f"- **Financial Cost at Risk:** **₹{cost_cr:.2f} Crores** in projected replacement, recruiting, and lost productivity costs.\n\n"
        f"#### Strategic Levers, Ranked by Model-Measured Effect:\n"
        + lever_lines
    )

    return {
        "query": req.query,
        "intent": "executive_overview",
        "headline": "Workforce Retention Overview & AI Recommendations",
        "answer": answer,
        "metrics": [
            {"label": "Workforce", "value": f"{total:,}", "badge": "Info"},
            {"label": "Predicted Attrition", "value": f"{avg_risk}%", "badge": "Warning"},
            {"label": "High-Risk Headcount", "value": f"{len(at_risk)} Staff", "badge": "Critical"},
            {"label": "Cost at Risk", "value": f"₹{cost_cr:.2f} Cr", "badge": "Critical"}
        ],
        "employees": critical_emps[:4],
        "recommendations": [
            "Explore department risk heatmaps in Executive Dashboard",
            "Simulate retention levers on top at-risk talent",
            "Download executive report summary"
        ],
        "suggestedPrompts": [
            "Show top 5 flight risks across all departments",
            "Why is Sales experiencing high attrition?",
            "Who is at risk due to overtime and burnout?",
            f"Draft a 1-on-1 retention plan for {who(critical_emps[0])}" if critical_emps else "Show top 5 flight risks across all departments"
        ]
    }


# Demo audit-log entries, scored by the champion model like any committed package.
# Listed newest first; recorded in that order so they get INT-101, INT-102.
SEED_INTERVENTIONS = [
    (CommitInterventionRequest(
        employee_id="EMP-1", salary_delta_pct=12, overtime_hours=12, remote_days=0,
        action_summary="Base Salary Calibration (+12%) & Overtime Cap", status="Approved",
        manager_notes="Fast-tracked retention package approved to prevent key account disruption."), "Today"),
    (CommitInterventionRequest(
        employee_id="EMP-4", promotion_fast_track=True, overtime_hours=10, remote_days=0,
        action_summary="Fast-Track Promotion Milestone & Workload Balancing", status="In Progress",
        manager_notes="Promotion review scheduled for the next quarterly cycle."), "Yesterday"),
]


def seed_interventions():
    for req, date in SEED_INTERVENTIONS:
        emp = next((e for e in cached_scored_employees if e['id'] == req.employee_id), None)
        if emp and emp['id'] in employee_feature_rows:
            record_intervention(emp, req, date=date)
    # record_intervention puts each entry on top; restore newest-first order.
    cached_interventions.reverse()


seed_interventions()
