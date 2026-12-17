const { generateScheduleCaption } = require('../lib/captionGenerator');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const {
      isoDate,
      areas = [],
      isFreeDelivery = true,
      isCOD = true,
      hasBulkDiscount = true,
      plants = [],
      extraNote = '',
      style = 'random',
      useAI = true,
      apiKey = '',
    } = body;

    if (!isoDate) {
      return res.status(400).json({ error: 'Please select a delivery date.' });
    }

    const result = await generateScheduleCaption({
      isoDate,
      areas,
      isFreeDelivery,
      isCOD,
      hasBulkDiscount,
      plants,
      extraNote,
      style,
      useAI,
      apiKey,
    });

    res.status(200).json(result);
  } catch (err) {
    console.error('Schedule caption error:', err);
    res.status(500).json({ error: err.message });
  }
};
