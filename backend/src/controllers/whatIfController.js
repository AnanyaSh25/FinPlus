const Transaction = require('../models/Transaction');

function buildFallbackProjection(input, history) {
  const {
    monthlyIncome,
    baseMonthlyExpense,
    expenseChangePct = 0,
    incomeChangePct = 0,
    extraMonthlySaving = 0,
    months = 12,
  } = input;

  const projectedIncome = monthlyIncome * (1 + Number(incomeChangePct) / 100);
  const projectedExpense = Math.max(
    0,
    baseMonthlyExpense * (1 + Number(expenseChangePct) / 100)
  );
  const monthlySavings =
    Math.max(0, projectedIncome - projectedExpense) +
    Math.max(0, Number(extraMonthlySaving));

  let cumulative = 0;
  const timeline = [];

  for (let m = 1; m <= months; m += 1) {
    cumulative += monthlySavings;
    timeline.push({
      month: m,
      projectedIncome: Number(projectedIncome.toFixed(2)),
      projectedExpense: Number(projectedExpense.toFixed(2)),
      monthlySavings: Number(monthlySavings.toFixed(2)),
      cumulativeSavings: Number(cumulative.toFixed(2)),
    });
  }

  return {
    months,
    projectedMonthlyIncome: Number(projectedIncome.toFixed(2)),
    projectedFirstMonthExpense: Number(projectedExpense.toFixed(2)),
    averageMonthlySavings: Number(monthlySavings.toFixed(2)),
    totalProjectedSavings: Number(cumulative.toFixed(2)),
    modelUsed: 'Fallback Deterministic Simulator (ML service offline)',
    historySamplesUsed: history.length,
    timeline,
  };
}

// POST /api/what-if
async function runWhatIfSimulation(req, res, next) {
  try {
    const {
      monthlyIncome,
      baseMonthlyExpense,
      expenseChangePct = 0,
      incomeChangePct = 0,
      extraMonthlySaving = 0,
      months = 12,
    } = req.body;

    if (!monthlyIncome || Number(monthlyIncome) <= 0) {
      return res
        .status(400)
        .json({ error: 'monthlyIncome must be greater than 0' });
    }

    if (baseMonthlyExpense === undefined || Number(baseMonthlyExpense) < 0) {
      return res
        .status(400)
        .json({ error: 'baseMonthlyExpense must be 0 or greater' });
    }

    const recentTransactions = await Transaction.find()
      .sort({ date: -1 })
      .limit(100)
      .select('amount type date -_id');

    const payload = {
      monthlyIncome: Number(monthlyIncome),
      baseMonthlyExpense: Number(baseMonthlyExpense),
      expenseChangePct: Number(expenseChangePct),
      incomeChangePct: Number(incomeChangePct),
      extraMonthlySaving: Number(extraMonthlySaving),
      months: Number(months),
      history: recentTransactions,
    };

    const mlUrl = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';

    try {
      const response = await fetch(`${mlUrl}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000),
      });

      if (!response.ok) {
        throw new Error(`ML service responded with status ${response.status}`);
      }

      const prediction = await response.json();
      return res.json({
        ...prediction,
        historySamplesUsed: recentTransactions.length,
      });
    } catch (mlErr) {
      console.warn('What-If ML fallback triggered:', mlErr.message);
      return res.json(buildFallbackProjection(payload, recentTransactions));
    }
  } catch (err) {
    next(err);
  }
}

module.exports = { runWhatIfSimulation };