// js/dashboard.js
const h1 = document.querySelector('.page-head h1');
  const profile = getUserProfile();
  if (h1 && profile.name) {
    h1.innerHTML = `Dashboard <span style="font-family:'IBM Plex Sans',sans-serif; font-size:15px; font-weight:400; color:var(--muted); margin-left:10px;">for ${profile.name}</span>`;
  }

document.addEventListener('DOMContentLoaded', async () => {
  const eyebrow = document.querySelector('.page-head .eyebrow');
  const heroFig = document.querySelector('.hero-stat .figure');
  const sideNums = document.querySelectorAll('.side-figure .n');
  const chartFrames = document.querySelectorAll('.chart-frame');
  const recentLedger = document.querySelector('.ledger');
  const goalSnap = document.querySelector('.goal');

  const now = new Date();
  eyebrow.textContent = `Overview · ${now.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })}`;

  try {
    const [txs, goals] = await Promise.all([FinAPI.getTransactions(), FinAPI.getGoals()]);

    // 1. Current month income, expenses & net cash flow
    const thisMonthTxs = txs.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    const activeSet = thisMonthTxs.length ? thisMonthTxs : txs;
    if (!thisMonthTxs.length && txs.length) {
      eyebrow.textContent = `Overview · All recorded activity (${txs.length} entries)`;
    }

    const income = activeSet
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = activeSet
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const net = income - expense;

    heroFig.textContent = `${net >= 0 ? '+' : '−'}${formatINR(net)}`;
    heroFig.style.color = net >= 0 ? 'var(--ink)' : 'var(--rust)';
    if (sideNums[0]) sideNums[0].textContent = formatINR(income);
    if (sideNums[1]) sideNums[1].textContent = formatINR(expense);

    // 2. Last 6 months Income vs Expense SVG line chart from real dates
    if (chartFrames[0]) {
      const months = [];
      for (let i = 5; i >= 0; i -= 1) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({
          year: d.getFullYear(),
          month: d.getMonth(),
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          inc: 0,
          exp: 0,
        });
      }

      txs.forEach((t) => {
        const d = new Date(t.date);
        const bucket = months.find(
          (m) => m.year === d.getFullYear() && m.month === d.getMonth()
        );
        if (bucket) {
          if (t.type === 'income') bucket.inc += t.amount;
          else bucket.exp += t.amount;
        }
      });

      const maxVal = Math.max(1000, ...months.map((m) => Math.max(m.inc, m.exp)));
      const xCoords = [10, 114, 218, 322, 426, 530];
      const toY = (v) => Math.round(130 - (v / maxVal) * 112);

      const incPts = months.map((m, i) => `${xCoords[i]},${toY(m.inc)}`).join(' ');
      const expPts = months.map((m, i) => `${xCoords[i]},${toY(m.exp)}`).join(' ');

      chartFrames[0].innerHTML = `
        <div class="chart-title">Income vs. expenses (last 6 months · peak ${formatINR(maxVal)})</div>
        <svg viewBox="0 0 560 160" width="100%" height="160">
          <polyline points="${incPts}" fill="none" stroke="var(--pine)" stroke-width="2.5"/>
          <polyline points="${expPts}" fill="none" stroke="var(--rust)" stroke-width="2.5"/>
          ${months
            .map(
              (m, i) => `
            <circle cx="${xCoords[i]}" cy="${toY(m.inc)}" r="3" fill="var(--pine)"/>
            <circle cx="${xCoords[i]}" cy="${toY(m.exp)}" r="3" fill="var(--rust)"/>
          `
            )
            .join('')}
          <g font-family="IBM Plex Mono" font-size="10" fill="var(--muted)">
            ${months
              .map((m, i) => `<text x="${xCoords[i] - 8}" y="152">${m.label}</text>`)
              .join('')}
          </g>
        </svg>
        <div style="display:flex; gap:20px; margin-top:6px; font-size:12px; color:var(--muted)">
          <span><span style="color:var(--pine)">●</span> Income</span>
          <span><span style="color:var(--rust)">●</span> Expenses</span>
        </div>
      `;
    }

    // 3. Real Spend by Category Donut Chart
    if (chartFrames[1]) {
      const expTxs = activeSet.filter((t) => t.type === 'expense');
      const totalExp = expTxs.reduce((s, t) => s + t.amount, 0);

      if (!totalExp) {
        chartFrames[1].innerHTML = `<div class="meta">No expenses logged yet. Add expenses in Transactions to see category breakdown.</div>`;
      } else {
        const byCat = {};
        expTxs.forEach((t) => {
          byCat[t.category] = (byCat[t.category] || 0) + t.amount;
        });

        const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
        const top3 = sorted.slice(0, 3);
        const restSum = sorted.slice(3).reduce((s, [, v]) => s + v, 0);
        if (restSum > 0) top3.push(['Other', restSum]);

        const colors = ['#2e8b57', '#b8902f', '#b5502f', '#6b8f7b'];
        const circumference = 2 * Math.PI * 80;
        let offset = 0;

        const circles = top3
          .map(([, amt], idx) => {
            const dash = (amt / totalExp) * circumference;
            const seg = `<circle r="80" cx="100" cy="100" fill="transparent" stroke="${
              colors[idx % colors.length]
            }" stroke-width="34" stroke-dasharray="${dash.toFixed(1)} ${circumference.toFixed(
              1
            )}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 100 100)"/>`;
            offset += dash;
            return seg;
          })
          .join('');

        const legend = top3
          .map(([cat, amt], idx) => {
            const pct = Math.round((amt / totalExp) * 100);
            return `<div><span style="color:${colors[idx % colors.length]}">●</span> ${cat} — <span class="mono">${pct}%</span> <span class="meta">(${formatINR(amt)})</span></div>`;
          })
          .join('');

        chartFrames[1].innerHTML = `
          <svg viewBox="0 0 200 200" width="140" height="140" style="float:left; margin-right:28px">${circles}</svg>
          <div style="display:flex; flex-direction:column; gap:10px; padding-top:6px; font-size:13.5px">${legend}</div>
          <div style="clear:both"></div>
        `;
      }
    }

    // 4. Recent Transactions from MongoDB
    if (!txs.length) {
      recentLedger.innerHTML = `<div class="ledger-row"><span class="meta">No transactions recorded yet. Head to <a href="transactions.html" style="color:var(--pine);text-decoration:underline">Transactions</a> to log your first entry.</span></div>`;
    } else {
      recentLedger.innerHTML = txs
        .slice(0, 5)
        .map((tx) => {
          const isInc = tx.type === 'income';
          const isSpike = tx.flag === 'above_usual';
          const tagClass = isInc ? 'tag gold' : isSpike ? 'tag rust' : 'tag';
          return `
            <div class="ledger-row">
              <div class="desc">
                <span class="title">${tx.title}</span>
                <span class="meta">${formatShortDate(tx.date)} · ${tx.note || 'Manual entry'}</span>
              </div>
              <span class="${tagClass}">${isSpike ? 'Above usual' : tx.category}</span>
              <span class="amount mono ${isInc ? 'pos' : 'neg'}">${isInc ? '+' : '−'}${formatINR(tx.amount)}</span>
            </div>
          `;
        })
        .join('');
    }

    // 5. Goals Snapshot from MongoDB
    if (goalSnap) {
      if (!goals.length) {
        goalSnap.innerHTML = `<span class="meta">No active goals yet. Create one in <a href="goals.html" style="color:var(--pine);text-decoration:underline">Goals</a>.</span>`;
      } else {
        const g = goals[0];
        const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
        goalSnap.innerHTML = `
          <div class="goal-top"><span class="name">${g.name}</span><span class="target mono">${formatINR(g.currentAmount)} / ${formatINR(g.targetAmount)}</span></div>
          <div class="goal-track">
            <div class="goal-fill" style="width:${pct}%"></div>
            <div class="milestone ${pct >= 25 ? 'hit' : ''}" style="left:25%"></div>
            <div class="milestone ${pct >= 50 ? 'hit' : ''}" style="left:50%"></div>
            <div class="milestone ${pct >= 75 ? 'hit' : ''}" style="left:75%"></div>
          </div>
          <div class="goal-foot"><span>${pct}% complete</span><span>Target: ${formatMonthYear(g.targetDate)}</span></div>
        `;
      }
    }
  } catch (err) {
    recentLedger.innerHTML = `<div class="ledger-row"><span style="color:var(--rust)">Could not reach backend: ${err.message}</span></div>`;
  }
});