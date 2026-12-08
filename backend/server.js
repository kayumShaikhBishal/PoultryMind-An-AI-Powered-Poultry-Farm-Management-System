const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/operations/inventory', require('./routes/inventory'));
app.use('/api/operations', require('./routes/operations'));
app.use('/api/finance', require('./routes/finance'));
app.use('/api/feed-plans', require('./routes/feedplans'));
app.use('/api/biosecurity', require('./routes/biosecurity'));
app.use('/api/ai', require('./routes/ai'));

app.get('/api/health', (req, res) => res.json({ status: 'PoultryMind Backend Running' }));
app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found.' }));

// Centralised error handler: never leaks SQL or stack details in production
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body.' });
  console.error('API error:', err.message);
  const body = { message: 'Server error' };
  if (process.env.NODE_ENV !== 'production') body.detail = err.message;
  res.status(500).json(body);
});

process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`PoultryMind API listening on port ${PORT}`));
}
module.exports = app;
