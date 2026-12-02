from typing import List, Optional
import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sklearn.linear_model import Ridge

app = FastAPI(title="FinPulse What-If ML Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://localhost:5000",
        "http://127.0.0.1:5000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class HistoryItem(BaseModel):
    amount: float
    type: str  # "income" or "expense"
    date: Optional[str] = None


class WhatIfRequest(BaseModel):
    monthlyIncome: float = Field(gt=0)
    baseMonthlyExpense: float = Field(ge=0)
    expenseChangePct: float = Field(default=0.0)   # e.g. -15 means 15% cut
    incomeChangePct: float = Field(default=0.0)    # e.g. +10 means 10% raise
    extraMonthlySaving: float = Field(default=0.0)
    months: int = Field(default=12, ge=1, le=60)
    history: List[HistoryItem] = []


def estimate_trend_adjustment(history: List[HistoryItem], base_expense: float) -> float:
    """Learns a simple monthly expense drift from historical expense entries."""
    expenses = [item.amount for item in history if item.type == "expense" and item.amount > 0]
    if len(expenses) < 4:
        return 0.0

    # Group into chunks (approx monthly buckets when enough entries exist)
    chunk_size = max(1, len(expenses) // 6)
    buckets = [
        float(np.mean(expenses[i : i + chunk_size]))
        for i in range(0, len(expenses), chunk_size)
        if len(expenses[i : i + chunk_size]) > 0
    ]

    if len(buckets) < 2:
        return 0.0

    X = np.arange(len(buckets)).reshape(-1, 1)
    y = np.array(buckets)
    model = Ridge(alpha=1.0)
    model.fit(X, y)

    # Slope per bucket, scaled gently and capped so predictions stay realistic
    slope = float(model.coef_[0])
    max_cap = max(200.0, base_expense * 0.05)
    return float(np.clip(slope * 0.25, -max_cap, max_cap))


@app.get("/health")
def health():
    return {"status": "ok", "service": "finpulse-ml"}


@app.post("/predict")
def predict_what_if(payload: WhatIfRequest):
    projected_income = payload.monthlyIncome * (1.0 + payload.incomeChangePct / 100.0)
    adjusted_base_expense = payload.baseMonthlyExpense * (
        1.0 + payload.expenseChangePct / 100.0
    )
    monthly_drift = estimate_trend_adjustment(payload.history, adjusted_base_expense)

    cumulative_savings = 0.0
    timeline = []

    for m in range(1, payload.months + 1):
        est_expense = max(0.0, adjusted_base_expense + monthly_drift * (m - 1))
        net_cashflow = projected_income - est_expense
        month_saving = max(0.0, net_cashflow) + max(0.0, payload.extraMonthlySaving)
        cumulative_savings += month_saving

        timeline.append(
            {
                "month": m,
                "projectedIncome": round(projected_income, 2),
                "projectedExpense": round(est_expense, 2),
                "monthlySavings": round(month_saving, 2),
                "cumulativeSavings": round(cumulative_savings, 2),
            }
        )

    avg_monthly_savings = round(cumulative_savings / payload.months, 2)

    return {
        "months": payload.months,
        "projectedMonthlyIncome": round(projected_income, 2),
        "projectedFirstMonthExpense": round(timeline[0]["projectedExpense"], 2),
        "averageMonthlySavings": avg_monthly_savings,
        "totalProjectedSavings": round(cumulative_savings, 2),
        "modelUsed": "RidgeTrend + Cashflow Simulator",
        "timeline": timeline,
    }