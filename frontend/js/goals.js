// js/goals.js
document.addEventListener('DOMContentLoaded', () => {
  const eyebrow = document.querySelector('.page-head .eyebrow');
  const newGoalBtn = document.querySelector('.main .btn-primary');
  const ledger = document.querySelector('.ledger');
  const calloutV = document.querySelector('.callout .v');

  const modal = document.createElement('div');
  modal.style.cssText =
    'display:none; position:fixed; inset:0; background:rgba(22,36,29,0.45); align-items:center; justify-content:center; z-index:50; padding:16px;';
  modal.innerHTML = `
    <div style="background:var(--sand); border:1px solid var(--line); border-radius:6px; padding:26px; width:100%; max-width:420px;">
      <h2 style="font-size:20px; margin-bottom:16px;">Create Savings Goal</h2>
      <form id="goal-form">
        <div class="field"><label>Goal Name</label><input name="name" required placeholder="e.g. Emergency Fund"></div>
        <div style="display:flex; gap:12px;">
          <div class="field" style="flex:1"><label>Target Amount (₹)</label><input name="targetAmount" type="number" min="1" required></div>
          <div class="field" style="flex:1"><label>Already Saved (₹)</label><input name="currentAmount" type="number" min="0" value="0"></div>
        </div>
        <div style="display:flex; gap:12px;">
          <div class="field" style="flex:1"><label>Monthly Plan (₹)</label><input name="monthlyContribution" type="number" min="0" value="2000"></div>
          <div class="field" style="flex:1"><label>Target Date</label><input name="targetDate" type="date" required></div>
        </div>
        <div class="field"><label>Priority</label>
          <select name="priority"><option>High</option><option selected>Medium</option><option>Low</option></select>
        </div>
        <div id="goal-err" style="color:var(--rust); font-size:13px; margin-bottom:10px;"></div>
        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:8px;">
          <button type="button" id="goal-cancel" class="btn btn-ghost">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Goal</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);

  const goalForm = modal.querySelector('#goal-form');
  const goalErr = modal.querySelector('#goal-err');

  newGoalBtn?.addEventListener('click', () => {
    goalErr.textContent = '';
    modal.style.display = 'flex';
  });
  modal.querySelector('#goal-cancel').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  async function loadGoals() {
    try {
      const goals = await FinAPI.getGoals();
      if (eyebrow) {
        eyebrow.textContent = `${goals.length} active goal${goals.length === 1 ? '' : 's'}`;
      }

      if (!goals.length) {
        ledger.innerHTML = `<div class="goal"><span class="meta">No savings goals yet. Click "+ New goal" to create one.</span></div>`;
        if (calloutV) calloutV.textContent = 'Create a goal above to see personalized pacing guidance.';
        return;
      }

      ledger.innerHTML = goals
        .map((g) => {
          const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
          const fillColor = pct < 35 ? 'background:var(--gold)' : '';
          const status = pct >= 100 ? 'completed!' : pct >= 45 ? 'on track' : 'building momentum';

          return `
            <div class="goal">
              <div class="goal-top">
                <span class="name">${g.name} <span class="tag" style="margin-left:6px">${g.priority || 'Medium'}</span></span>
                <span class="target mono">${formatINR(g.currentAmount)} / ${formatINR(g.targetAmount)}</span>
              </div>
              <div class="goal-track">
                <div class="goal-fill" style="width:${pct}%; ${fillColor}"></div>
                <div class="milestone ${pct >= 25 ? 'hit' : ''}" style="left:25%"></div>
                <div class="milestone ${pct >= 50 ? 'hit' : ''}" style="left:50%"></div>
                <div class="milestone ${pct >= 75 ? 'hit' : ''}" style="left:75%"></div>
              </div>
              <div class="goal-foot">
                <span>${pct}% complete · ${status}</span>
                <span style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
                  <span>Target: ${formatMonthYear(g.targetDate)}</span>
                  <button type="button" data-contrib="${g._id}" class="btn btn-ghost" style="padding:3px 10px; font-size:12px;">+ Add funds</button>
                  <button type="button" data-del-goal="${g._id}" style="background:none;border:none;color:var(--muted);cursor:pointer;">✕</button>
                </span>
              </div>
            </div>
          `;
        })
        .join('');

      const first = goals[0];
      const rem = Math.max(0, first.targetAmount - first.currentAmount);
      if (calloutV) {
        calloutV.textContent =
          rem === 0
            ? `"${first.name}" is 100% funded!`
            : `${formatINR(rem)} remaining on "${first.name}" — test monthly savings in What-If Modeler`;
      }
    } catch (err) {
      ledger.innerHTML = `<div class="goal"><span style="color:var(--rust)">Backend error: ${err.message}</span></div>`;
    }
  }

  goalForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    goalErr.textContent = '';
    try {
      const fd = new FormData(goalForm);
      await FinAPI.createGoal({
        name: fd.get('name'),
        targetAmount: Number(fd.get('targetAmount')),
        currentAmount: Number(fd.get('currentAmount')) || 0,
        monthlyContribution: Number(fd.get('monthlyContribution')) || 0,
        targetDate: fd.get('targetDate'),
        priority: fd.get('priority'),
      });
      goalForm.reset();
      modal.style.display = 'none';
      await loadGoals();
    } catch (err) {
      goalErr.textContent = err.message;
    }
  });

  ledger.addEventListener('click', async (e) => {
    const contribId = e.target.getAttribute('data-contrib');
    if (contribId) {
      const amt = prompt('Enter contribution amount (₹):', '1000');
      if (amt && Number(amt) > 0) {
        try {
          await FinAPI.contributeGoal(contribId, Number(amt));
          await loadGoals();
        } catch (err) {
          alert(err.message);
        }
      }
      return;
    }

    const delId = e.target.getAttribute('data-del-goal');
    if (delId && confirm('Delete this goal?')) {
      try {
        await FinAPI.deleteGoal(delId);
        await loadGoals();
      } catch (err) {
        alert(err.message);
      }
    }
  });

  loadGoals();
});