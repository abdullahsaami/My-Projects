const express = require('express');
const app = express();
const port = process.env.PORT || 3003;

app.get('/', (req, res) => res.json({ status: 'ok', service: 'business-intelligence-tool' }));
app.post('/api/query', (req, res) => res.json({ rows: 42, columns: ['name', 'value'] }));

app.listen(port, () => console.log(`BI Tool running on port ${port}`));
module.exports = app;
