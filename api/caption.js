const { generateCaption } = require('../lib/captionGenerator');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const {
      isoDate,
      items = [],
      isLateUpload = false,
      isFreeDelivery = false,
      plantsNote = '',
      showModeTags,
      useAI = true,
      apiKey = '',
    } = body;

    if (!items.length) {
      return res.status(400).json({ error: 'Please add at least one transaction item.' });
    }

    const result = await generateCaption({
      isoDate,
      items,
      isLateUpload,
      isFreeDelivery,
      plantsNote,
      showModeTags,
      useAI,
      apiKey,
    });

    res.status(200).json(result);
  } catch (err) {
    console.error('Caption error:', err);
    res.status(500).json({ error: err.message });
  }
};
