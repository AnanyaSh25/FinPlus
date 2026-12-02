// js/transactions.js
document.addEventListener('DOMContentLoaded', () => {
  const eyebrow = document.querySelector('.page-head .eyebrow');
  const toolbar = document.querySelector('.toolbar');
  const searchInput = toolbar.querySelector('input[type="text"]');
  const [catSelect, rangeSelect] = toolbar.querySelectorAll('select');
  const addBtn = toolbar.querySelector('.btn-primary');
  const ledger = document.querySelector('.ledger');

  const categories = getAllCategories();
  catSelect.innerHTML =
    `<option>All categories</option>` +
    categories.map((c) => `<option>${c}</option>`).join('') +
    `<option>Income</option>`;

  const modal = document.createElement('div');
  modal.style.cssText =
    'display:none; position:fixed; inset:0; background:rgba(22,36,29,0.45); align-items:center; justify-content:center; z-index:50;';
  modal.innerHTML = `
    <div style="background:var(--sand); border:1px solid var(--line); border-radius:6px; padding:26px; width:100%; max-width:420px;">
      <h2 style="font-size:20px; margin-bottom:16px;">New Transaction</h2>
      <form id="tx-form">
        <div class="field"><label>Description</label><input name="title" required placeholder="e.g. Swiggy — Lunch"></div>
        <div style="display:flex; gap:12px;">
          <div class="field" style="flex:1"><label>Amount (₹)</label><input name="amount" type="number" min="1" step="0.01" required></div>
          <div class="field" style="flex:1"><label>Type</label>
            <select name="type"><option value="expense">Expense</option><option value="income">Income</option></select>
          </div>
        </div>
        <div style="display:flex; gap:12px;">
          <div class="field" style="flex:1"><label>Category</label>
            <select name="category">
              ${categories.map((c) => `<option>${c}</option>`).join('')}
              <option>Income</option>
            </select>
          </div>
          <div class="field" style="flex:1"><label>Date</label><input name="date" type="date"></div>
        </div>
        <div class="field"><label>Note (optional)</label><input name="note" placeholder="Manual entry"></div>
        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:8px;">
          <button type="button" id="tx-cancel" class="btn btn-ghost">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);

  const txForm = modal.querySelector('#tx-form');
  txForm.date.value = new Date().toISOString().slice(0, 10);

  // Auto-switch category to Income if user selects Type = Income
  txForm.type.addEventListener('change', () => {
    if (txForm.type.value === 'income') txForm.category.value = 'Income';
  });

  addBtn.addEventListener('click', () => (modal.style.display = 'flex'));
  modal.querySelector('#tx-cancel').addEventListener('click', () => (modal.style.display = 'none'));

  function mapRange(label) {
    if (label.includes('30')) return '30d';
    if (label.includes('90')) return '90d';
    if (label.includes('year')) return '1y';
    return 'all';
  }

  async function loadTransactions() {
    try {
      const items = await FinAPI.getTransactions({
        search: searchInput.value.trim(),
        category: catSelect.value,
        range: mapRange(rangeSelect.value),
      });

      eyebrow.textContent = `${items.length} transaction${items.length === 1 ? '' : 's'}`;

      if (!items.length) {
        ledger.innerHTML = `<div class="ledger-row"><span class="meta">No transactions match your filters yet. Click "+ Add transaction" to log one.</span></div>`;
        return;
      }

      ledger.innerHTML = items
        .map((tx) => {
          const isInc = tx.type === 'income';
          const isSpike = tx.flag === 'above_usual';
          const tagClass = isInc ? 'tag gold' : isSpike ? 'tag rust' : 'tag';
          const tagText = isSpike ? 'Above usual' : tx.category;
          const sign = isInc ? '+' : '−';
          const amtClass = isInc ? 'pos' : 'neg';

          return `
            <div class="ledger-row">
              <div class="desc" style="flex:2">
                <span class="title">${tx.title}</span>
                <span class="meta">${tx.note || 'Manual entry'}</span>
              </div>
              <span class="${tagClass}">${tagText}</span>
              <span class="meta mono" style="width:90px">${formatShortDate(tx.date)}</span>
              <span class="amount mono ${amtClass}" style="width:110px; text-align:right">${sign}${formatINR(tx.amount)}</span>
              <button data-del="${tx._id}" title="Delete" style="background:none;border:none;color:var(--muted);cursor:pointer;font-size:14px;">✕</button>
            </div>
          `;
        })
        .join('');
    } catch (err) {
      ledger.innerHTML = `<div class="ledger-row"><span style="color:var(--rust)">Backend error: ${err.message}</span></div>`;
    }
  }

  txForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(txForm);
    await FinAPI.createTransaction({
      title: fd.get('title'),
      amount: Number(fd.get('amount')),
      type: fd.get('type'),
      category: fd.get('category'),
      date: fd.get('date'),
      note: fd.get('note') || undefined,
    });
    txForm.reset();
    txForm.date.value = new Date().toISOString().slice(0, 10);
    modal.style.display = 'none';
    loadTransactions();
  });

  ledger.addEventListener('click', async (e) => {
    const id = e.target.getAttribute('data-del');
    if (id && confirm('Delete this transaction?')) {
      await FinAPI.deleteTransaction(id);
      loadTransactions();
    }
  });

  searchInput.addEventListener('input', loadTransactions);
  catSelect.addEventListener('change', loadTransactions);
  rangeSelect.addEventListener('change', loadTransactions);

  loadTransactions();
});