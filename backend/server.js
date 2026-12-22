const express = require('express');
const cors = require('cors');
require('dotenv').config();
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Rolls Rise Backend is Running!');
});

// GET all purchases
app.get('/api/purchases', async (req, res) => {
  const result = await pool.query('SELECT * FROM purchases ORDER BY date DESC, id DESC');
  res.json(result.rows);
});

// ADD a new purchase
app.post('/api/purchases', async (req, res) => {
  const { date, item, qty, rate } = req.body;
  const q = Number(qty) || 0;
  const r = Number(rate) || 0;
  const total = q * r;
  const result = await pool.query(
    'INSERT INTO purchases (date, item, qty, rate, total) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [date, item, q, r, total]
  );
  res.json(result.rows[0]);
});

// DELETE a purchase
app.delete('/api/purchases/:id', async (req, res) => {
  await pool.query('DELETE FROM purchases WHERE id = $1', [req.params.id]);
  res.json({ message: 'Deleted' });
});

// GET all sales
app.get('/api/sales', async (req, res) => {
  const result = await pool.query('SELECT * FROM sales ORDER BY date DESC, id DESC');
  res.json(result.rows);
});

// ADD a new sale
app.post('/api/sales', async (req, res) => {
  const { date, item, qty, rate } = req.body;
  const q = Number(qty) || 0;
  const r = Number(rate) || 0;
  const total = q * r;
  const result = await pool.query(
    'INSERT INTO sales (date, item, qty, rate, total) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [date, item, q, r, total]
  );
  res.json(result.rows[0]);
});

// DELETE a sale
app.delete('/api/sales/:id', async (req, res) => {
  await pool.query('DELETE FROM sales WHERE id = $1', [req.params.id]);
  res.json({ message: 'Deleted' });
});
// ---------- UMARABAD ----------

app.get('/api/umarabad/purchases', async (req, res) => {
  const result = await pool.query('SELECT * FROM umarabad_purchases ORDER BY date DESC, id DESC');
  res.json(result.rows);
});

app.post('/api/umarabad/purchases', async (req, res) => {
  const { date, item, qty, rate } = req.body;
  const q = Number(qty) || 0;
  const r = Number(rate) || 0;
  const total = q * r;
  const result = await pool.query(
    'INSERT INTO umarabad_purchases (date, item, qty, rate, total) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [date, item, q, r, total]
  );
  res.json(result.rows[0]);
});

app.delete('/api/umarabad/purchases/:id', async (req, res) => {
  await pool.query('DELETE FROM umarabad_purchases WHERE id = $1', [req.params.id]);
  res.json({ message: 'Deleted' });
});

app.get('/api/umarabad/sales', async (req, res) => {
  const result = await pool.query('SELECT * FROM umarabad_sales ORDER BY date DESC, id DESC');
  res.json(result.rows);
});

app.post('/api/umarabad/sales', async (req, res) => {
  const { date, item, qty, rate } = req.body;
  const q = Number(qty) || 0;
  const r = Number(rate) || 0;
  const total = q * r;
  const result = await pool.query(
    'INSERT INTO umarabad_sales (date, item, qty, rate, total) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [date, item, q, r, total]
  );
  res.json(result.rows[0]);
});

app.delete('/api/umarabad/sales/:id', async (req, res) => {
  await pool.query('DELETE FROM umarabad_sales WHERE id = $1', [req.params.id]);
  res.json({ message: 'Deleted' });
});


// GET summary for top cards
app.get('/api/summary', async (req, res) => {
  const p = await pool.query('SELECT COALESCE(SUM(total), 0) as total FROM purchases');
  const s = await pool.query('SELECT COALESCE(SUM(total), 0) as total FROM sales');
  const purchase = Number(p.rows[0].total);
  const sales = Number(s.rows[0].total);
  res.json({ purchase, sales, profit: sales - purchase });
});

app.listen(process.env.PORT, () => {
  console.log('Backend running on port 5000');
});