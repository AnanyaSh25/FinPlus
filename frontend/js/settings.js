// js/settings.js
document.addEventListener('DOMContentLoaded', () => {
  const toggles = document.querySelectorAll('.toggle');
  const buttons = document.querySelectorAll('.setting-row .btn');
  const prefs = getPreferences();

  if (prefs.highContrast && toggles[0]) toggles[0].classList.add('on');
  if (prefs.reduceMotion && toggles[2]) toggles[2].classList.add('on');

  toggles.forEach((toggle, idx) => {
    toggle.style.cursor = 'pointer';
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('on');
      if (idx === 0) savePreferences({ highContrast: toggle.classList.contains('on') });
      else if (idx === 2) savePreferences({ reduceMotion: toggle.classList.contains('on') });
    });
  });

  // Manage Custom Categories
  const manageBtn = [...buttons].find((b) => b.textContent.trim() === 'Manage');
  if (manageBtn) {
    manageBtn.addEventListener('click', () => {
      const current = getPreferences().customCategories || [];
      const name = prompt(
        `Current custom categories: ${current.length ? current.join(', ') : 'None'}\n\nEnter a new category name to add:`
      );
      if (name && name.trim()) {
        savePreferences({ customCategories: [...new Set([...current, name.trim()])] });
        alert(`Added "${name.trim()}"! It will now appear in Transactions.`);
      }
    });
  }

  // Export CSV
  const exportBtn = [...buttons].find((b) => b.textContent.trim() === 'Export');
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      const txs = await FinAPI.getTransactions();
      const rows = [
        ['Title', 'Type', 'Category', 'Amount', 'Date', 'Note', 'Flag'],
        ...txs.map((t) => [t.title, t.type, t.category, t.amount, t.date, t.note, t.flag]),
      ];
      const csv = rows
        .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'finpulse-transactions.csv';
      a.click();
    });
  }

  // Clear all MongoDB transactions & goals (so user can start fresh anytime)
  const clearBtn = [...buttons].find((b) => b.textContent.trim() === 'Clear data');
  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      if (!confirm('Delete ALL transactions and goals from your database?')) return;
      const [txs, goals] = await Promise.all([FinAPI.getTransactions(), FinAPI.getGoals()]);
      await Promise.all([
        ...txs.map((t) => FinAPI.deleteTransaction(t._id)),
        ...goals.map((g) => FinAPI.deleteGoal(g._id)),
      ]);
      alert('All transactions and goals cleared!');
    });
  }
});