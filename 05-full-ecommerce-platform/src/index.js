const express = require('express');
const app = express();
const port = process.env.PORT || 3004;

app.get('/', (req, res) => res.json({ status: 'ok', service: 'full-ecommerce-platform' }));
app.get('/api/products', (req, res) => res.json([{ id: 1, name: 'Widget', price: 9.99 }]));
app.post('/api/cart', (req, res) => res.json({ items: [], total: 0 }));
app.post('/api/checkout', (req, res) => res.json({ orderId: 'ORD-001', status: 'confirmed' }));

app.listen(port, () => console.log(`E-Commerce Platform running on port ${port}`));
module.exports = app;
