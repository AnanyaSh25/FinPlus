// js/modeler.js
document.addEventListener('DOMContentLoaded', async () => {
  const eyebrow = document.querySelector('.page-head .eyebrow');
  const resetLink = document.querySelector('.section-head .link');
  const main = document.querySelector('.main');
  const svg = document.querySelector('.chart-frame svg');
  const polylines = svg ? svg.querySelectorAll('polyline') : [];
  const calloutK = document.querySelector('.callout .k');
  const calloutV = document.querySelector('.callout .v');
  const calloutBtns = document.querySelectorAll('.callout .btn');
  const applyBtn = calloutBtns[0];
  const keepBtn = calloutBtns[1];

  let txs = [];
  let goals = [];
  try {
    [txs, goals] = await Promise.all([FinAPI.getTransactions(), FinAPI.getGoals()]);
  } catch (_) {}

  const monthlyHistory = buildMonthlyHistory(txs);
  const activeGoal = goals[0] || null;

  if (eyebrow) {
    eyebrow.textContent = activeGoal
      ? `Simulating: ${activeGoal.name} (${formatINR(activeGoal.currentAmount)} / ${formatINR(activeGoal.targetAmount)})`
      : 'Simulating: Monthly Cash Flow';
  }

  const incomeTxs = txs.filter((t) => t.type === 'income');
  const expenseTxs = txs.filter((t) => t.type === 'expense');

  const monthlyIncome = incomeTxs.length
    ? incomeTxs.reduce((s, t) => s + t.amount, 0)
    : 25000;

  const catTotals = {};
  expenseTxs.forEach((t) => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });

  let categories = Object.entries(catTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, actual]) => ({ name, actual: Math.round(actual) }));

  if (!categories.length) {
    categories = [
      { name: 'Food & Dining', actual: 5000 },
      { name: 'Transport', actual: 2500 },
      { name: 'Subscriptions', actual: 1000 },
      { name: 'Shopping', actual: 3000 },
    ];
  }

  document.querySelectorAll('.slider-row').forEach((el) => el.remove());
  const timelineHeading = main ? [...main.querySelectorAll('.section-head')][1] : null;

  const sliderRows = categories.map((cat) => {
    const maxRange = Math.max(5000, Math.round(cat.actual * 2.5));
    const row = document.createElement('div');
    row.className = 'slider-row';
    row.innerHTML = `
      <div class="slider-top">
        <span class="cat">${cat.name} <span class="meta">(actual: ${formatINR(cat.actual)})</span></span>
        <span class="mono">${formatINR(cat.actual)} / mo</span>
      </div>
      <input type="range" min="0" max="${maxRange}" step="50" value="${cat.actual}" data-actual="${cat.actual}">
    `;
    if (timelineHeading && main) {
      main.insertBefore(row, timelineHeading);
    }
    return row;
  });

  function buildMonthlyHistory(transactions) {
    const byMonth = {};
    transactions.forEach((t) => {
      const d = new Date(t.date);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!byMonth[key]) byMonth[key] = { month: key, income: 0, expense: 0 };
      if (t.type === 'income') byMonth[key].income += Number(t.amount) || 0;
      else byMonth[key].expense += Number(t.amount) || 0;
    });
    return Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month));
  }

  function getSliderTotal() {
    let sum = 0;
    sliderRows.forEach((row) => {
      const range = row.querySelector('input[type="range"]');
      const label = row.querySelector('.slider-top .mono');
      const val = Number(range.value);
      if (label) label.textContent = `${formatINR(val)} / mo`;
      sum += val;
    });
    return sum;
  }

  function localTimeline(income, expense, months = 6) {
    const monthlySavings = income - expense;
    let cum = 0;
    const timeline = [];
    for (let m = 1; m <= months; m += 1) {
      cum += monthlySavings;
      timeline.push({ month: m, monthlySavings, cumulativeSavings: cum });
    }
    return {
      totalProjectedSavings: cum,
      averageMonthlySavings: monthlySavings,
      modelUsed: 'Local Cashflow Fallback',
      historySamplesUsed: monthlyHistory.length,
      timeline,
    };
  }

  function renderSvgLines(baselinePts, simPts) {
    if (!polylines.length) return;
    const all = [...baselinePts, ...simPts];
    const minVal = Math.min(...all, 0);
    const maxVal = Math.max(...all, 1);
    const span = Math.max(1, maxVal - minVal);

    const toPoints = (arr) =>
      arr
        .map((v, i) => {
          const x = Math.round((i / Math.max(1, arr.length - 1)) * 500);
          const y = Math.round(138 - ((v - minVal) / span) * 118);
          return `${x},${y}`;
        })
        .join(' ');

    if (polylines[0]) polylines[0].setAttribute('points', toPoints(baselinePts));
    if (polylines[1]) polylines[1].setAttribute('points', toPoints(simPts));
  }

  let debounceTimer = null;

  async function runSimulation() {
    const simulatedExpense = getSliderTotal();
    const actualExpense = categories.reduce((s, c) => s + c.actual, 0);

    let baselineRes;
    let simRes;

    try {
      [baselineRes, simRes] = await Promise.all([
        FinAPI.runWhatIf({
          monthlyIncome,
          baseMonthlyExpense: actualExpense,
          history: monthlyHistory,
          months: 6,
        }),
        FinAPI.runWhatIf({
          monthlyIncome,
          baseMonthlyExpense: simulatedExpense,
          history: monthlyHistory,
          months: 6,
        }),
      ]);
    } catch (_) {
      baselineRes = localTimeline(monthlyIncome, actualExpense, 6);
      simRes = localTimeline(monthlyIncome, simulatedExpense, 6);
    }

    const baseSeries = [0, ...baselineRes.timeline.map((t) => t.cumulativeSavings)];
    const simSeries = [0, ...simRes.timeline.map((t) => t.cumulativeSavings)];
    renderSvgLines(baseSeries, simSeries);

    const diff = simRes.totalProjectedSavings - baselineRes.totalProjectedSavings;
    let goalNote = '';
    if (activeGoal && simRes.averageMonthlySavings > 0) {
      const remaining = Math.max(0, activeGoal.targetAmount - activeGoal.currentAmount);
      const monthsNeeded = Math.ceil(remaining / simRes.averageMonthlySavings);
      goalNote = ` · "${activeGoal.name}" in ~${monthsNeeded} mo`;
    }

    const samples = simRes.historySamplesUsed ?? monthlyHistory.length;
    if (calloutK) {
      calloutK.textContent = `PROJECTION · ${(simRes.modelUsed || 'SIMULATOR').toUpperCase()} (${samples} MO HIST)`;
    }
    if (calloutV) {
      calloutV.textContent = `6-mo savings: ${formatINR(simRes.totalProjectedSavings)} (${
        diff >= 0 ? '+' : '−'
      }${formatINR(diff)} vs. actuals)${goalNote}`;
    }
  }

  sliderRows.forEach((row) => {
    const range = row.querySelector('input[type="range"]');
    range.addEventListener('input', () => {
      getSliderTotal();
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(runSimulation, 120);
    });
  });

  resetLink?.addEventListener('click', (e) => {
    e.preventDefault();
    sliderRows.forEach((row) => {
      const r = row.querySelector('input[type="range"]');
      r.value = r.getAttribute('data-actual');
    });
    runSimulation();
  });

  if (applyBtn) {
    applyBtn.textContent = 'Trim categories by 15%';
    applyBtn.addEventListener('click', () => {
      sliderRows.forEach((row) => {
        const r = row.querySelector('input[type="range"]');
        r.value = Math.round(Number(r.value) * 0.85);
      });
      runSimulation();
    });
  }

  keepBtn?.addEventListener('click', runSimulation);

  runSimulation();
});