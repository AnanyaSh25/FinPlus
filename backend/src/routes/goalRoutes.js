const express = require('express');
const {
  getGoals,
  createGoal,
  contributeToGoal,
  deleteGoal,
} = require('../controllers/goalController');

const router = express.Router();

router.get('/', getGoals);
router.post('/', createGoal);
router.patch('/:id/contribute', contributeToGoal);
router.delete('/:id', deleteGoal);

module.exports = router;