function formatDisplayDate(isoDate) {
  const parts = String(isoDate || '').split('-');
  if (parts.length !== 3) return isoDate;
  const [yyyy, mm, dd] = parts;
  return `${mm}/${dd}/${yyyy.slice(-2)}`;
}

const OPENING_LINES = [
  '🌿 Another blessed and productive plant day for Leni\'s Nursery! Maraming salamat po sa lahat ng nagtiwala at umorder today! 💚',
  '🌱 Fresh from the nursery straight to your gardens! Thank you so much po to all our dear plantitos and plantitas! ✨',
  '🍃 Happy planting, Bicol! Super thankful po kami sa patuloy ninyong suporta sa aming munting nursery. 💚',
  '☀️ Another successful round of plant deliveries and transactions! Salamat po sa tiwala, mga ka-plantito at ka-plantita! 🌿',
  '💚 Grateful for every single order today! Nawa\'y lumago at mamunga nang sagana ang inyong mga bagong tanim! 🌱',
  '🌿 Spreading greenery across Bicol one seedling at a time! Maraming salamat po sa inyong lahat! ✨',
  '🪴 Fresh, healthy seedlings safely turned over to their new homes! Thank you so much po for choosing Leni\'s Nursery! 💚',
  '🌼 Another joyful day sharing healthy plants with fellow garden lovers! Salamat po nang marami sa tiwala! 🌱',
  '🌳 Nothing beats seeing our seedlings head off to loving gardens! Thank you po sa lahat ng bumili at nag-abang! 💚',
  '✨ Blessed day indeed! Maraming salamat po sa patuloy na pagtangkilik sa aming mga pananim. Happy gardening po! 🌿',
];

const REPEAT_ORDER_OPENING_LINES = [
  '💚 Nothing makes us happier than seeing our dear suki come back for more! Maraming salamat po sa mga repeat orders at sa patuloy ninyong tiwala sa Leni\'s Nursery! 🌿',
  '🌿 Proof that healthy, quality seedlings bring happy plantitos and plantitas back! Thank you so much po sa ating mga repeat buyers at bagong customers today! ✨',
  '🌱 Nakakataba ng puso ang mga repeat orders! Maraming salamat po sa inyong pagbabalik-tangkilik at patuloy na pagsuporta sa aming nursery! 💚',
  '🪴 Another blessed day filled with returning suki and fresh orders! Thank you po for trusting Leni\'s Nursery again and again! 🌿',
  '✨ Grateful beyond words for today\'s repeat orders! Iba talaga ang saya kapag bumabalik ang mga suki para dagdagan ang kanilang garden! 💚',
  '🍃 From first-time buyers to loyal suki—maraming salamat po sa lahat ng nagtiwala at nag-repeat order today! Happy planting po! 🌱',
];

const ALL_REPEAT_OPENING_LINES = [
  '💚 All repeat orders today! Nakakataba po talaga ng puso ang patuloy ninyong tiwala sa Leni\'s Nursery. Maraming salamat po, mga suki! 🌿',
  '🌿 Pure suki love today! Every single order is a repeat buyer—thank you so much po for always choosing our seedlings for your gardens! ✨',
  '🌱 Kapag maganda ang tubo, siguradong may balik! Maraming salamat po sa lahat ng ating loyal suki na nag-repeat order today! 💚',
];

const PLANT_HIGHLIGHTS = [
  '🌱 Assorted Grafted Fruit-bearing trees, Seed-grown seedlings, Garden Soil, and Dwarf Coconut seedlings',
  '🌱 Healthy Grafted Fruit-bearing seedlings, Ornamentals, Dwarf Coconuts, and rich Garden Soil',
  '🌱 Freshly picked Grafted Fruit trees, Seed-grown plants, Dwarf Coconut, and organic Garden Soil',
  '🌱 Assorted Fruit-bearing seedlings, Flowering plants, Dwarf Coconuts, and Garden Soil',
];

const CTA_LINES = [
  '💌 PM lang po for inquiries, price list, and orders! Available for Delivery, Meet-up, and Pick-up sa nursery! 🌿',
  '💌 Message us anytime for available seedlings—open po kami for Delivery, Meet-up, at Pick-up! Reserve yours now! 🌱',
  '💌 Interested in starting your own backyard orchard? PM lang po! Pwede po Delivery, Meet-up, o Pick-up directly sa nursery! 💚',
  '💌 Open for reservations for our next Delivery & Meet-up route, o pwede rin mag-Pick-up sa nursery! Send us a PM lang po. 🪴',
  '💌 Gusto rin magpatanim? PM lang po kami for inquiries! We offer Delivery, Meet-up, and Nursery Pick-up! 🌿',
  '💌 Thank you po ulit! For orders via Delivery, Meet-up, or Pick-up, just send us a direct message. Happy gardening! ✨',
];

const HASHTAGS = [
  '#LenisNursery #BicolPlants #FruitBearingSeedlings #Plantito #Plantita #HappyPlanting',
  '#LenisNursery #BicolPlantNursery #GraftedSeedlings #BackyardGarden #SupportLocalBicol',
  '#LenisNursery #ProofOfTransaction #BicolGardeners #SeedlingsForSale #PlantLoversPH',
];

const REPEAT_HASHTAGS = [
  '#LenisNursery #RepeatOrder #TrustedNursery #BicolPlants #FruitBearingSeedlings #HappyPlanting',
  '#LenisNursery #SukiLove #RepeatCustomer #BicolPlantNursery #GraftedSeedlings #SupportLocalBicol',
  '#LenisNursery #RepeatOrders #ProofOfTransaction #BicolGardeners #PlantLoversPH',
];

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatModeList(modes, isFreeDelivery) {
  const ordered = [];
  if (modes.includes('delivery')) {
    ordered.push(isFreeDelivery ? 'Free Delivery' : 'Delivery');
  }
  if (modes.includes('meetup')) {
    ordered.push('Meet-up');
  }
  if (modes.includes('pickup')) {
    ordered.push('Pick-up');
  }

  if (ordered.length === 0) return 'Delivery';
  if (ordered.length === 1) return ordered[0];
  if (ordered.length === 2) return `${ordered[0]} and ${ordered[1]}`;
  return `${ordered.slice(0, -1).join(', ')}, and ${ordered[ordered.length - 1]}`;
}

function buildStructuredLines({ isoDate, items, isLateUpload, isFreeDelivery, showModeTags }) {
  const displayDate = formatDisplayDate(isoDate);
  const uniqueModes = [...new Set(items.map((it) => it.mode))];
  const modeSummary = formatModeList(uniqueModes, isFreeDelivery);

  const hasBothDeliveryAndMeetup =
    uniqueModes.includes('delivery') && uniqueModes.includes('meetup');
  const tagModes = typeof showModeTags === 'boolean' ? showModeTags : hasBothDeliveryAndMeetup;

  const repeatCount = items.filter((it) => Boolean(it.isRepeatOrder)).length;

  const lines = [];
  if (isLateUpload) {
    lines.push('‼️Late Upload');
  }
  lines.push(`‼️Sold via ${modeSummary} (${displayDate})`);

  for (const item of items) {
    const tags = [];
    if (item.mode === 'pickup') {
      const pickupText = item.labelText || 'Sold via Pick-up';
      if (item.isRepeatOrder) tags.push('Repeat Order');
      const suffix = tags.length ? ` (${tags.join(' • ')})` : '';
      lines.push(`📌 ${pickupText}${suffix}`);
    } else {
      if (tagModes) {
        tags.push(item.mode === 'delivery' ? 'Delivery' : 'Meet-up');
      }
      if (item.isRepeatOrder) {
        tags.push('Repeat Order');
      }
      const suffix = tags.length ? ` (${tags.join(' • ')})` : '';
      lines.push(`📌 ${item.labelText}${suffix}`);
    }
  }

  return { lines, displayDate, modeSummary, repeatCount };
}

function generateLocalCaption({
  isoDate,
  items,
  isLateUpload = false,
  isFreeDelivery = false,
  plantsNote = '',
  showModeTags,
}) {
  const { lines, repeatCount } = buildStructuredLines({
    isoDate,
    items,
    isLateUpload,
    isFreeDelivery,
    showModeTags,
  });

  const allRepeat = items.length > 0 && repeatCount === items.length;
  let opening;
  if (allRepeat) {
    opening = pickRandom(ALL_REPEAT_OPENING_LINES);
  } else if (repeatCount > 0) {
    opening = pickRandom(REPEAT_ORDER_OPENING_LINES);
  } else {
    opening = pickRandom(OPENING_LINES);
  }

  const plantLine = plantsNote.trim()
    ? `🌱 ${plantsNote.trim()}`
    : pickRandom(PLANT_HIGHLIGHTS);
  const cta = pickRandom(CTA_LINES);
  const tags = pickRandom(repeatCount > 0 ? REPEAT_HASHTAGS : HASHTAGS);

  const caption = [
    opening,
    '',
    ...lines,
    '',
    plantLine,
    cta,
    '',
    tags,
  ].join('\n');

  return {
    caption,
    source: 'built-in',
  };
}

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
];

async function callGemini(apiKey, prompt, generationConfig) {
  let lastError = null;
  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return { text, model };
      lastError = new Error(`Gemini (${model}) returned an empty caption`);
      continue;
    }

    const errText = await res.text();
    lastError = new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
    // Fall back to next model on unavailable / high-demand / rate-limited responses
    if (![404, 429, 503].includes(res.status)) {
      throw lastError;
    }
  }
  throw lastError || new Error('Gemini API call failed');
}

async function generateAICaption({
  apiKey,
  isoDate,
  items,
  isLateUpload = false,
  isFreeDelivery = false,
  plantsNote = '',
  showModeTags,
}) {
  const { lines, displayDate, modeSummary, repeatCount } = buildStructuredLines({
    isoDate,
    items,
    isLateUpload,
    isFreeDelivery,
    showModeTags,
  });

  const structuredBlock = lines.join('\n');
  const plantInfo = plantsNote.trim() || 'Assorted Grafted Fruit-bearing seedlings, Seed-grown plants, Garden Soil, and Dwarf Coconut seedlings';
  const allRepeat = items.length > 0 && repeatCount === items.length;

  let repeatInstruction = '';
  if (allRepeat) {
    repeatInstruction = `\n- IMPORTANT: Every single transaction today (${repeatCount}/${items.length}) is a REPEAT ORDER from returning suki customers! Celebrate and warmly thank our loyal returning suki in the opening message, and include #RepeatOrder or #SukiLove in the hashtags.`;
  } else if (repeatCount > 0) {
    repeatInstruction = `\n- IMPORTANT: ${repeatCount} out of ${items.length} transactions today are REPEAT ORDERS from returning suki customers (marked "(Repeat Order)" in the list). Naturally highlight and express gratitude for our returning suki alongside new buyers in the opening message, and include #RepeatOrder in the hashtags.`;
  }

  const prompt = `You are writing a warm, pleasing Facebook post caption for "Leni's Nursery", a local plant nursery in Bicol, Philippines.

Write a short, friendly, natural Taglish (Filipino + English) Facebook post caption celebrating today's plant transactions.
Follow these rules strictly:
1. Start with a short, warm, joyful 1-2 sentence greeting/thank-you message (with 1-2 fitting plant emojis).${repeatInstruction}
2. Include the EXACT transaction list block below verbatim (do not alter the dates, emojis, tags, or addresses):
${structuredBlock}
3. After the list, add a 🌱 line mentioning the plants: ${plantInfo}
4. End with a warm, inviting 1-sentence 💌 call-to-action inviting readers to PM for inquiries/orders and promoting that we accept Delivery, Meet-up, and Pick-up at the nursery, plus 3-5 relevant hashtags like #LenisNursery #BicolPlants.
5. Keep it concise, authentic, and ready to paste directly into Facebook. Do not wrap in markdown code fences or add explanations.
Date: ${displayDate}, Modes: ${modeSummary}.`;

  const { text } = await callGemini(apiKey, prompt, {
    temperature: 0.9,
    maxOutputTokens: 512,
  });

  return {
    caption: text,
    source: 'gemini-ai',
  };
}

async function generateCaption(options) {
  const effectiveKey = (options.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (effectiveKey && options.useAI !== false) {
    try {
      return await generateAICaption({ ...options, apiKey: effectiveKey });
    } catch (err) {
      console.warn('AI caption generation failed, falling back to built-in generator:', err.message);
      const fallback = generateLocalCaption(options);
      return {
        ...fallback,
        warning: `AI unavailable (${err.message}). Used built-in generator instead.`,
      };
    }
  }
  return generateLocalCaption(options);
}

const SCHEDULE_TAGALOG_DAYS = [
  'Linggo',
  'Lunes',
  'Martes',
  'Miyerkules',
  'Huwebes',
  'Biyernes',
  'Sabado',
];

const SCHEDULE_SHORT_MONTHS = [
  'Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June',
  'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.',
];

function formatScheduleDatePhrase(isoDate) {
  const parts = String(isoDate || '').split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));

  const monthStr = SCHEDULE_SHORT_MONTHS[m - 1] || '';
  const dateLabel = `${monthStr} ${d}`;
  const dayName = SCHEDULE_TAGALOG_DAYS[target.getDay()];

  if (diffDays === 0) return `ngayong araw, ${dateLabel}`;
  if (diffDays === 1) return `bukas, ${dateLabel} (${dayName})`;
  if (diffDays > 1 && diffDays <= 7) return `sa ${dayName}, ${dateLabel}`;
  return `sa ${dayName}, ${dateLabel}`;
}

const SCHEDULE_OPENINGS = [
  '🌿 Mga ka-plantito at ka-plantita! Open na po ulit kami for pre-orders! 💚',
  '🌱 Magpapatanim na naman tayo! Sabay na po kayo sa aming delivery route! ✨',
  '🍃 Good news po sa mga plant lovers! May delivery schedule na naman si Leni\'s Nursery! 💚',
  '☀️ Handa na po ang aming fresh at healthy seedlings para sa inyong garden! 🌿',
  '🪴 Gusto magdagdag ng tanim sa bakuran? Sakto, may biyahe po kami! 💚',
  '',
];

const SCHEDULE_PASABAY_LINES = [
  '‼️ PM lang po sa gusto MAGPASABAY!',
  '📩 PM lang po para makasabay ang inyong orders!',
  '‼️ Open for reservations—PM lang po sa gusto magpasabay!',
  '📌 Magpasabay na po habang may slot pa sa biyahe!',
];

const SCHEDULE_CTA_LINES = [
  '💌 Marami pong iba\'t-ibang plants! Open din po for Meet-up at Pick-up sa nursery—PM lang po para sa complete price list at orders! 🌿',
  '💌 PM lang po para sa orders (Delivery, Meet-up, o Pick-up) at listahan ng available seedlings! 💚',
  '💌 Message us anytime para sa available varieties! Pwede pong Delivery, Meet-up along the route, o Pick-up directly sa nursery! 🌱',
  '💌 Send us a PM lang po para makapili ng seedlings—we accept Delivery, Meet-up, and Pick-up orders! ✨',
];

const SCHEDULE_HASHTAGS = [
  '#LenisNursery #BicolPlants #FreeDeliveryBicol #SeedlingsForSale #Plantito #Plantita',
  '#LenisNursery #GraftedFruitTrees #BicolPlantNursery #BackyardGarden #COD',
  '#LenisNursery #BicolGardeners #FruitBearingSeedlings #DwarfCoconut #GardenSoil',
];

function generateLocalScheduleCaption({
  isoDate,
  areas = [],
  isFreeDelivery = true,
  isCOD = true,
  hasBulkDiscount = true,
  plants = [],
  extraNote = '',
  style = 'random',
}) {
  const datePhrase = formatScheduleDatePhrase(isoDate);
  const areaText = areas.length > 0 ? areas.join(' & ') : 'Bicol';
  const chosenStyle = style === 'random' ? (Math.random() < 0.6 ? 'detailed' : 'short') : style;

  const plantList = plants.length > 0
    ? plants
    : [
        'Grafted Fruit Bearings',
        'Budded Calamansi',
        'Dwarf Coconuts',
        'Forest Trees',
        'Ornamental Trees',
        'Plant Cuttings',
        'Seed-grown Plants',
        'Garden Soil',
      ];

  const deliveryPerk = isFreeDelivery && isCOD
    ? 'FREE DELIVERY po ito (COD)'
    : isFreeDelivery
    ? 'FREE DELIVERY po ito'
    : isCOD
    ? 'Cash on Delivery (COD) po ito'
    : 'Safe delivery straight to your area';

  const opening = pickRandom(SCHEDULE_OPENINGS);
  const cta = pickRandom(SCHEDULE_CTA_LINES);
  const tags = pickRandom(SCHEDULE_HASHTAGS);

  if (chosenStyle === 'short') {
    const lines = [];
    if (opening) {
      lines.push(opening, '');
    }
    lines.push(`📌 Delivery po ulit kami ${datePhrase} sa ${areaText} area!`);
    lines.push(`📌 ${deliveryPerk}`);
    lines.push('📌 Pwede rin po Meet-up along the route o Pick-up directly sa nursery!');
    if (hasBulkDiscount) {
      lines.push('📌 With Freebies & Discount sa maramihang orders!');
    }
    lines.push(`📌 Available po mga ${plantList.join(', ')}.`);
    if (extraNote.trim()) {
      lines.push(`🌿 ${extraNote.trim()}`);
    }
    lines.push('', cta, '', tags);

    return {
      caption: lines.join('\n'),
      source: 'built-in',
    };
  }

  // Detailed / bulleted style (matching nov9.md)
  const lines = [];
  if (opening) {
    lines.push(opening, '');
  }
  lines.push(`‼️ DELIVERY po ulit kami ${datePhrase} sa ${areaText.toUpperCase()} area po.`);
  lines.push(`‼️ ${deliveryPerk}`);
  lines.push('‼️ Open din po kami for MEET-UP at PICK-UP sa nursery!');
  lines.push(pickRandom(SCHEDULE_PASABAY_LINES));
  if (hasBulkDiscount) {
    lines.push('‼️ With Freebies and Discount sa Maramihang Orders');
  }
  lines.push('');
  lines.push('🌱 FOR SALE:');
  for (const p of plantList) {
    const icon = /soil/i.test(p) ? '🪴' : '🌱';
    lines.push(`     ${icon} ${p}`);
  }
  if (extraNote.trim()) {
    lines.push('', `✨ ${extraNote.trim()}`);
  }
  lines.push('', cta, '', tags);

  return {
    caption: lines.join('\n'),
    source: 'built-in',
  };
}

const SCHEDULE_AI_VIBES = [
  'Warm, neighborly, and welcoming Bicol plant nursery vibe — friendly Taglish.',
  'Upbeat weekend-gardening energy — exciting and motivating for plantitos and plantitas.',
  'Short, crisp, easy-to-scan pasabay announcement — punchy and direct.',
  'Dreamy backyard orchard & green-home vibe — inspiring people to start planting fruit trees.',
  'Casual, authentic small-business voice — like chatting with a suki on Facebook.',
  'Fresh morning harvest energy — emphasizing healthy, ready-to-plant seedlings straight from the nursery.',
];

async function generateAIScheduleCaption({
  apiKey,
  isoDate,
  areas = [],
  isFreeDelivery = true,
  isCOD = true,
  hasBulkDiscount = true,
  plants = [],
  extraNote = '',
  style = 'random',
}) {
  const datePhrase = formatScheduleDatePhrase(isoDate);
  const areaText = areas.length > 0 ? areas.join(' & ') : 'Bicol';
  const plantList = plants.length > 0
    ? plants
    : [
        'Grafted Fruit Bearings',
        'Budded Calamansi',
        'Dwarf Coconuts',
        'Forest Trees',
        'Ornamental Trees',
        'Plant Cuttings',
        'Seed-grown Plants',
        'Garden Soil',
      ];

  const vibe = pickRandom(SCHEDULE_AI_VIBES);
  const styleHint =
    style === 'short'
      ? 'Keep it short, punchy, and direct (4–6 lines with 📌 or 🌿 bullets, similar to Example 2).'
      : style === 'detailed'
      ? 'Use a structured, eye-catching layout with ‼️ highlights and a 🌱 FOR SALE bulleted list (similar to Example 1).'
      : 'Freely choose the best layout (either short & punchy or structured with a FOR SALE list) so each post feels fresh and distinct.';

  const prompt = `You are writing an original, engaging Facebook post caption for "Leni's Nursery", a local plant nursery in Bicol, Philippines, to ANNOUNCE an upcoming delivery schedule and collect pre-orders ("pasabay").

Here are 2 real past examples of Leni's Nursery's style (use as inspiration for tone & format, NOT to copy word-for-word):
---
Example 1:
‼️ DELIVERY po ulit kami bukas, Nov. 9 sa NAGA, CAM SUR area po.
‼️ FREE DELIVERY po ito (COD)
‼️ PM lang po sa gusto MAGPASABAY
‼️ With Freebies and Discount sa Maramihang Orders
🌱 FOR SALE:
     🌱 Grafted Fruit Bearings
     🌱 Budded Calamansi
     🌱 Dwarf Coconuts
     🌱 Forest Trees
     🌱 Ornamental Trees
     🌱 Plant Cuttings
     🌱 Seed-grown Plants
     🪴 Garden Soil
💌 Marami pong iba't-ibang plants, pm lang po para sa list

Example 2:
📌 Delivery po ulit kami sa sabado, nov 21 sa Sorsogon area
📌 Free delivery po, COD
📌 Available po mga grafted fruit trees, budded calamansi, dwarf coconuts, forest trees, seed-grown plants, at garden soil.
Pm lang po para sa orders
---

Now write a FRESH, ORIGINAL caption for this new schedule:
- Delivery Date: ${datePhrase} (${isoDate})
- Target Area(s): ${areaText} area
- Free Delivery: ${isFreeDelivery ? 'Yes' : 'No'}
- Cash on Delivery (COD): ${isCOD ? 'Yes' : 'No'}
- Freebies & Discount for Bulk Orders: ${hasBulkDiscount ? 'Yes' : 'No'}
- Plants for sale: ${plantList.join(', ')}
${extraNote.trim() ? `- Extra promo/note: ${extraNote.trim()}` : ''}
- Creative angle for this post: ${vibe}

Rules:
1. Write in warm, natural, inviting Taglish (Filipino + English) that feels genuinely human—not robotic or overly formal.
2. ${styleHint}
3. Clearly mention the delivery date, target area, enabled perks (Free Delivery, COD, freebies/discount), and invite readers to PM to "magpasabay" or ask for the price list.
4. ALSO naturally promote that we accept Meet-up (along the route / area) and Pick-up (directly at the nursery) for customers who prefer those options.
5. Vary your opening hook, wording, emoji choices, and CTA so every generated caption feels fresh and unique.
6. End with 3–5 fitting hashtags (including #LenisNursery).
7. Output ONLY the ready-to-paste Facebook caption with no markdown code fences or commentary.`;

  const { text } = await callGemini(apiKey, prompt, {
    temperature: 1.05,
    topP: 0.95,
    maxOutputTokens: 600,
  });

  return {
    caption: text,
    source: 'gemini-ai',
  };
}

async function generateScheduleCaption(options) {
  const effectiveKey = (options.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (effectiveKey && options.useAI !== false) {
    try {
      return await generateAIScheduleCaption({ ...options, apiKey: effectiveKey });
    } catch (err) {
      console.warn('AI schedule caption failed, falling back to built-in generator:', err.message);
      const fallback = generateLocalScheduleCaption(options);
      return {
        ...fallback,
        warning: `AI unavailable (${err.message}). Used built-in generator instead.`,
      };
    }
  }
  return generateLocalScheduleCaption(options);
}

module.exports = {
  generateCaption,
  generateLocalCaption,
  generateScheduleCaption,
  generateLocalScheduleCaption,
  buildStructuredLines,
};
