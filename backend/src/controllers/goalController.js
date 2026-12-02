const Goal = require('../models/Goal');

// GET /api/goals
async function getGoals(req, res, next) {
  try {
    const goals = await Goal.find().sort({ createdAt: -1 });
    res.json(goals);
  } catch (err) {
    next(err);
  }
}

// POST /api/goals
async function createGoal(req, res, next) {
  try {
    const {
      name,
      targetAmount,
      currentAmount = 0,
      targetDate,
      monthlyContribution = 0,
      priority = 'Medium',
    } = req.body;

    const goal = await Goal.create({
      name,
      targetAmount: Number(targetAmount),
      currentAmount: Number(currentAmount),
      targetDate: new Date(targetDate),
      monthlyContribution: Number(monthlyContribution),
      priority,
    });

    res.status(201).json(goal);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/goals/:id/contribute
async function contributeToGoal(req, res, next) {
  try {
    const addAmount = Number(req.body.amount);
    if (!addAmount || addAmount <= 0) {
      return res.status(400).json({ error: 'Contribution amount must be > 0' });
    }

    const goal = await Goal.findById(req.params.id);
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    goal.currentAmount = Number((goal.currentAmount + addAmount).toFixed(2));
    await goal.save();

    res.json(goal);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/goals/:id
async function deleteGoal(req, res, next) {
  try {
    const deleted = await Goal.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Goal not found' });
    }
    res.json({ message: 'Goal deleted', id: deleted._id });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getGoals,
  createGoal,
  contributeToGoal,
  deleteGoal,
};