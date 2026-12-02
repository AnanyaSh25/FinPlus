const Transaction = require('../models/Transaction');

// GET /api/transactions
async function getTransactions(req, res, next) {
  try {
    const {
      search,
      category,
      type,
      range,
      sort = 'date',
      order = 'desc',
    } = req.query;

    const filter = {};

    if (category && category !== 'All categories') {
      filter.category = category;
    }

    if (type && ['income', 'expense'].includes(type)) {
      filter.type = type;
    }

    if (search && search.trim()) {
      filter.title = { $regex: search.trim(), $options: 'i' };
    }

    if (range && range !== 'all') {
      const now = new Date();
      let startDate = null;

      if (range === '30d') {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (range === '90d') {
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      } else if (range === '1y') {
        startDate = new Date(now.getFullYear(), 0, 1);
      }

      if (startDate) {
        filter.date = { $gte: startDate };
      }
    }

    const allowedSort = ['date', 'amount', 'category', 'createdAt'];
    const sortField = allowedSort.includes(sort) ? sort : 'date';
    const sortDir = order === 'asc' ? 1 : -1;

    const transactions = await Transaction.find(filter).sort({
      [sortField]: sortDir,
      createdAt: -1,
    });

    res.json(transactions);
  } catch (err) {
    next(err);
  }
}

// POST /api/transactions
async function createTransaction(req, res, next) {
  try {
    const { title, amount, type, category, date, note } = req.body;
    const numericAmount = Number(amount);
    const cleanCategory = (category || 'Other').trim();
    let flag = 'normal';
    let computedNote = note;

    // Auto-flag expense spikes (> 40% above category average of recent entries)
    if (type === 'expense' && numericAmount > 0) {
      const recent = await Transaction.find({
        type: 'expense',
        category: cleanCategory,
      })
        .sort({ date: -1 })
        .limit(10);

      if (recent.length >= 3) {
        const avg =
          recent.reduce((sum, item) => sum + item.amount, 0) / recent.length;
        if (numericAmount > avg * 1.4) {
          flag = 'above_usual';
          if (!computedNote) {
            computedNote = 'Above category average';
          }
        }
      }
    }

    const transaction = await Transaction.create({
      title,
      amount: numericAmount,
      type,
      category: cleanCategory,
      date: date ? new Date(date) : new Date(),
      note: computedNote || 'Manual entry',
      flag,
    });

    res.status(201).json(transaction);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/transactions/:id
async function updateTransaction(req, res, next) {
  try {
    const updates = { ...req.body };
    if (updates.amount !== undefined) updates.amount = Number(updates.amount);
    if (updates.date !== undefined) updates.date = new Date(updates.date);

    const updated = await Transaction.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/transactions/:id
async function deleteTransaction(req, res, next) {
  try {
    const deleted = await Transaction.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ message: 'Transaction deleted', id: deleted._id });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};