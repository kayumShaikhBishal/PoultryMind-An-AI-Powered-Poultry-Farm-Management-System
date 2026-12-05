const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/operations', require('./routes/operations'));
app.use('/api/finance', require('./routes/finance'));
app.use('/api/biosecurity', require('./routes/biosecurity'));
app.use('/api/ai', require('./routes/ai'));

app.get('/api/health', (req, res) => res.json({ status: 'PoultryMind Backend Running' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`PoultryMind API listening on port ${PORT}`));