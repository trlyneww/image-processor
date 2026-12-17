require('dotenv').config();
const express = require('express');
const path = require('path');

const statusHandler = require('./api/status');
const captionHandler = require('./api/caption');
const scheduleCaptionHandler = require('./api/schedule-caption');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

app.use(express.json({ limit: '1mb' }));
app.use(express.static(PUBLIC_DIR));

// Stateless zero-storage API routes (identical to Vercel Serverless Functions)
app.get('/api/status', statusHandler);
app.post('/api/caption', captionHandler);
app.post('/api/schedule-caption', scheduleCaptionHandler);

app.listen(PORT, () => {
  console.log(`Leni's Nursery Post Studio (zero-storage) running at http://localhost:${PORT}`);
});
