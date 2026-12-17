module.exports = function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  res.status(200).json({
    watermarkAvailable: true,
    serverAiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    storageFree: true,
  });
};
