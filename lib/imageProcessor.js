const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT_DIR = path.join(__dirname, '..');
const PUSHPIN_SVG = path.join(ROOT_DIR, 'assets', 'pushpin.svg');
const DEFAULT_WATERMARK = path.join(ROOT_DIR, 'watermark.png');

function runMagick(args) {
  return new Promise((resolve, reject) => {
    execFile('magick', args, { windowsHide: true, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        return reject(new Error(`ImageMagick failed: ${stderr || err.message}`));
      }
      resolve(stdout.trim());
    });
  });
}

async function getImageDimensions(imagePath) {
  const out = await runMagick([imagePath, '-auto-orient', '-format', '%w %h', 'info:']);
  const [w, h] = out.split(/\s+/).map(Number);
  if (!w || !h) {
    throw new Error(`Could not determine image dimensions for ${imagePath}`);
  }
  return { width: w, height: h };
}

function wrapText(text, maxCharsPerLine = 32) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxCharsPerLine) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function slugify(str) {
  return (str || 'photo')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'photo';
}

/**
 * Format YYYY-MM-DD -> MM/DD/YY (matching sample posts like 10/26/26)
 */
function formatDisplayDate(isoDate) {
  const parts = String(isoDate || '').split('-');
  if (parts.length !== 3) return isoDate;
  const [yyyy, mm, dd] = parts;
  return `${mm}/${dd}/${yyyy.slice(-2)}`;
}

/**
 * Process a single uploaded image using ImageMagick:
 * - Auto-orients image based on EXIF
 * - Renders a centered label block with red pushpin + address + date + drop shadow
 * - Optionally applies Leni's Nursery watermark in bottom-right corner
 * - Saves JPEG into output/<dateFolder>/
 */
async function processTransactionImage({
  inputPath,
  outputDir,
  index,
  mode,
  labelText,
  isoDate,
  position = 'lower',
  applyWatermark = false,
}) {
  fs.mkdirSync(outputDir, { recursive: true });

  const { width, height } = await getImageDimensions(inputPath);
  const displayDate = formatDisplayDate(isoDate);

  // Proportional sizing based on image width
  const addressFontSize = Math.max(24, Math.min(110, Math.round(width * 0.044)));
  const dateFontSize = Math.max(20, Math.min(84, Math.round(width * 0.035)));
  const pinSize = Math.round(addressFontSize * 1.15);
  const pinGap = Math.round(addressFontSize * 0.28);

  const lines = wrapText(labelText, 34);
  const firstLine = lines[0] || '';
  const extraLines = lines.slice(1);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lenis-img-'));
  const pinPng = path.join(tmpDir, 'pin.png');
  const firstLinePng = path.join(tmpDir, 'line1.png');
  const row1Png = path.join(tmpDir, 'row1.png');
  const textBlockPng = path.join(tmpDir, 'block.png');
  const shadowedBlockPng = path.join(tmpDir, 'shadowed.png');
  const wmPng = path.join(tmpDir, 'wm.png');

  const safeSlug = slugify(`${mode}-${labelText}`);
  const numPrefix = String(index + 1).padStart(2, '0');
  const fileName = `${numPrefix}_${safeSlug}.jpg`;
  const outputPath = path.join(outputDir, fileName);

  try {
    // 1. Render crisp red pushpin PNG from SVG
    await runMagick([
      '-background', 'none',
      '-density', '300',
      PUSHPIN_SVG,
      '-resize', `${pinSize}x${pinSize}`,
      pinPng,
    ]);

    // 2. Render first line text on transparent background
    await runMagick([
      '-background', 'none',
      '-fill', 'white',
      '-font', 'Segoe-UI-Semibold',
      '-pointsize', String(addressFontSize),
      '-gravity', 'center',
      `label:${firstLine}`,
      firstLinePng,
    ]);

    // 3. Combine pushpin + small gap + first line horizontally
    await runMagick([
      '-background', 'none',
      '-gravity', 'center',
      pinPng,
      '-size', `${pinGap}x1`, 'xc:none',
      firstLinePng,
      '+append',
      row1Png,
    ]);

    // 4. Build vertical stack: row1 + any wrapped address lines + date line
    const stackArgs = ['-background', 'none', '-gravity', 'center', row1Png];

    for (const extra of extraLines) {
      const extraPng = path.join(tmpDir, `extra_${stackArgs.length}.png`);
      await runMagick([
        '-background', 'none',
        '-fill', 'white',
        '-font', 'Segoe-UI-Semibold',
        '-pointsize', String(addressFontSize),
        '-gravity', 'center',
        `label:${extra}`,
        extraPng,
      ]);
      stackArgs.push(extraPng);
    }

    // Small vertical spacer before date
    const dateGap = Math.max(6, Math.round(addressFontSize * 0.22));
    stackArgs.push('-size', `1x${dateGap}`, 'xc:none');

    // Date line
    const datePng = path.join(tmpDir, 'date.png');
    await runMagick([
      '-background', 'none',
      '-fill', 'white',
      '-font', 'Segoe-UI-Semibold',
      '-pointsize', String(dateFontSize),
      '-gravity', 'center',
      `label:${displayDate}`,
      datePng,
    ]);
    stackArgs.push(datePng);

    // Append vertically & add slight padding for drop shadow
    stackArgs.push('-append', '-bordercolor', 'none', '-border', '24x24', textBlockPng);
    await runMagick(stackArgs);

    // Constrain overlay width to max 92% of photo width if very long
    const maxOverlayWidth = Math.round(width * 0.92);
    await runMagick([
      textBlockPng,
      '-resize', `${maxOverlayWidth}x>`,
      textBlockPng,
    ]);

    // 5. Add clean soft drop shadow behind text & pushpin for contrast over any background
    await runMagick([
      textBlockPng,
      '(', '+clone', '-background', 'black', '-shadow', '80x6+3+4', ')',
      '+swap',
      '-background', 'none',
      '-layers', 'merge',
      '+repage',
      shadowedBlockPng,
    ]);

    // 6. Determine vertical offset based on position ('top' | 'center' | 'bottom')
    let gravity = 'center';
    let geometry = '+0+0';
    if (position === 'bottom' || position === 'lower') {
      gravity = 'south';
      const bottomOffset = Math.round(height * 0.10);
      geometry = `+0+${bottomOffset}`;
    } else if (position === 'top' || position === 'upper') {
      gravity = 'north';
      const topOffset = Math.round(height * 0.08);
      geometry = `+0+${topOffset}`;
    } else {
      gravity = 'center';
      geometry = '+0+0';
    }

    // 7. Composite overlay (and optional watermark) onto the oriented photo
    const finalArgs = [
      inputPath,
      '-auto-orient',
      shadowedBlockPng,
      '-gravity', gravity,
      '-geometry', geometry,
      '-composite',
    ];

    if (applyWatermark && fs.existsSync(DEFAULT_WATERMARK)) {
      // Follow WATERMARK_REFERENCE.md (70% scaled watermark, southeast +10+10)
      await runMagick([DEFAULT_WATERMARK, '-resize', '70%', wmPng]);
      finalArgs.push(
        wmPng,
        '-gravity', 'southeast',
        '-geometry', '+10+10',
        '-composite'
      );
    }

    finalArgs.push('-quality', '92', outputPath);
    await runMagick(finalArgs);

    return {
      fileName,
      outputPath,
      width,
      height,
    };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

module.exports = {
  processTransactionImage,
  formatDisplayDate,
};
