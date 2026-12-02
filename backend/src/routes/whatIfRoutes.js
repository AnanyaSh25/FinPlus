const express = require('express');
const { runWhatIfSimulation } = require('../controllers/whatIfController');

const router = express.Router();

router.post('/', runWhatIfSimulation);

module.exports = router;