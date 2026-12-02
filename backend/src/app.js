const express = require('express');
const cors = require('cors');
const transactionRoutes = require('./routes/transactionRoutes');
const goalRoutes = require('./routes/goalRoutes');
const whatIfRoutes = require('./routes/whatIfRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'finpulse-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/transactions', transactionRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/what-if', whatIfRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;