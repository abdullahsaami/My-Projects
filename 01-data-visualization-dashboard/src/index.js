const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'data-visualization-dashboard' });
});

app.get('/api/charts', (req, res) => {
  res.json([
    { id: 1, type: 'bar', title: 'Sales by Region' },
    { id: 2, type: 'line', title: 'Revenue Over Time' },
    { id: 3, type: 'pie', title: 'Market Share' },
  ]);
});

app.listen(port, () => {
  console.log(`Dashboard running on port ${port}`);
});

module.exports = app;
