const fs = require('fs');
const path = require('path');

const BASE = 'https://psgc.gitlab.io/api';
const REGION_CODE = '050000000';

const PROVINCE_SHORT_NAMES = {
  'Albay': 'Albay',
  'Camarines Norte': 'Cam Norte',
  'Camarines Sur': 'Cam Sur',
  'Catanduanes': 'Catanduanes',
  'Masbate': 'Masbate',
  'Sorsogon': 'Sorsogon',
};

function cleanCityName(name) {
  const match = name.match(/^City of (.+)$/i);
  if (match) return `${match[1]} City`;
  return name;
}

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
}

async function main() {
  const outPath = path.join(__dirname, '..', 'public', 'data', 'bicol-locations.json');
  if (fs.existsSync(outPath) && !process.argv.includes('--force')) {
    console.log('Bicol locations already cached at', outPath);
    return;
  }

  console.log('Fetching Bicol Region (Region V) PSGC locations...');
  const [provinces, allCitiesMunis] = await Promise.all([
    fetchJson(`${BASE}/regions/${REGION_CODE}/provinces/`),
    fetchJson(`${BASE}/regions/${REGION_CODE}/cities-municipalities/`),
  ]);

  const provMap = new Map();
  for (const p of provinces) {
    provMap.set(p.code, {
      code: p.code,
      name: p.name,
      shortName: PROVINCE_SHORT_NAMES[p.name] || p.name,
      cities: [],
    });
  }

  for (const cm of allCitiesMunis) {
    let pCode = cm.provinceCode;
    if (!pCode || !provMap.has(pCode)) {
      const prefix = cm.code.slice(0, 4) + '00000';
      if (provMap.has(prefix)) pCode = prefix;
    }
    const prov = provMap.get(pCode);
    if (!prov) continue;
    prov.cities.push({
      code: cm.code,
      name: cleanCityName(cm.name),
      barangays: [],
    });
  }

  const flatCities = [];
  for (const prov of provMap.values()) {
    prov.cities.sort((a, b) => a.name.localeCompare(b.name));
    for (const c of prov.cities) flatCities.push(c);
  }

  const BATCH_SIZE = 20;
  for (let i = 0; i < flatCities.length; i += BATCH_SIZE) {
    const batch = flatCities.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (city) => {
        const brgys = await fetchJson(`${BASE}/cities-municipalities/${city.code}/barangays/`);
        city.barangays = brgys.map((b) => b.name).sort((a, b) => a.localeCompare(b));
      })
    );
  }

  const result = {
    region: 'Bicol Region (Region V)',
    provinces: Array.from(provMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(result), 'utf8');
  console.log(`Generated ${outPath} (${flatCities.length} cities/municipalities)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
