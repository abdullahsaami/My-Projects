const express = require('express');
const app = express();
const port = process.env.PORT || 3001;

app.get('/', (req, res) => res.json({ status: 'ok', service: 'devops-dashboard' }));
app.get('/api/metrics', (req, res) => res.json([{ name: 'cpu', value: 42 }, { name: 'memory', value: 68 }]));
app.get('/api/alerts', (req, res) => res.json([{ level: 'info', message: 'All systems operational' }]));

app.listen(port, () => console.log(`DevOps Dashboard running on port ${port}`));
module.exports = app;
