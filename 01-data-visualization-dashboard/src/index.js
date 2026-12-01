const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const salesData = require('./data/salesData');

app.get('/api/sales', (req, res) => {
  const { region, year } = req.query;
  let data = salesData;
  if (region) data = data.filter((d) => d.region === region);
  if (year) data = data.filter((d) => d.year === Number(year));
  res.json(data);
});

app.get('/api/summary', (req, res) => {
  const totalRevenue = salesData.reduce((s, d) => s + d.revenue, 0);
  const totalUnits = salesData.reduce((s, d) => s + d.units, 0);
  const regions = [...new Set(salesData.map((d) => d.region))];
  res.json({ totalRevenue, totalUnits, regions, recordCount: salesData.length });
});

app.listen(port, () => {
  console.log(`Data Visualization Dashboard running at http://localhost:${port}`);
});

module.exports = app;
