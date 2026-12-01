const express = require('express');
const app = express();
const port = process.env.PORT || 3002;

app.get('/', (req, res) => res.json({ status: 'ok', service: 'delivery-route-optimizer' }));
app.post('/api/optimize', (req, res) => res.json({ route: ['A', 'B', 'C'], distance: 12.5, time: 24 }));

app.listen(port, () => console.log(`Route Optimizer running on port ${port}`));
module.exports = app;
