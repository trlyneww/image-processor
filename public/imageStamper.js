/* global document, window, Image, createImageBitmap, URL */

/**
 * Pure client-side HTML5 Canvas image stamper.
 * Stamps the red pushpin, address, date, drop shadow, and optional Leni's Nursery watermark
 * entirely in the browser with ZERO server storage and ZERO upload size limits.
 */
(function (global) {
  let cachedPinImg = null;
  let cachedWatermarkImg = null;

  function loadImageUrl(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load asset: ${url}`));
      img.src = url;
    });
  }

  async function getPushpinImage() {
    if (!cachedPinImg) {
      cachedPinImg = await loadImageUrl('/assets/pushpin.svg');
    }
    return cachedPinImg;
  }

  async function getWatermarkImage() {
    if (!cachedWatermarkImg) {
      cachedWatermarkImg = await loadImageUrl('/assets/watermark.webp');
    }
    return cachedWatermarkImg;
  }

  async function decodePhotoFile(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close && bitmap.close(),
        };
      } catch {
        // Fallback to HTMLImageElement below
      }
    }
    const objUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageUrl(objUrl);
      return {
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objUrl),
      };
    } catch (err) {
      URL.revokeObjectURL(objUrl);
      throw err;
    }
  }

  function wrapText(text, maxCharsPerLine = 34) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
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

  function formatDisplayDate(isoDate) {
    const parts = String(isoDate || '').split('-');
    if (parts.length !== 3) return isoDate;
    const [yyyy, mm, dd] = parts;
    return `${mm}/${dd}/${yyyy.slice(-2)}`;
  }

  function slugify(str) {
    return (
      String(str || 'photo')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60) || 'photo'
    );
  }

  async function stampTransactionImage({
    file,
    index,
    mode,
    labelText,
    isoDate,
    position = 'bottom',
    applyWatermark = false,
  }) {
    const decoded = await decodePhotoFile(file);
    const { width, height } = decoded;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      // 1. Draw full-resolution oriented photo
      ctx.drawImage(decoded.source, 0, 0, width, height);

      // 2. Compute proportional typography sizing
      const fontFamily = '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif';
      let addressFontSize = Math.max(24, Math.min(110, Math.round(width * 0.044)));
      let dateFontSize = Math.max(20, Math.min(84, Math.round(width * 0.035)));
      let pinSize = Math.round(addressFontSize * 1.15);
      let pinGap = Math.round(addressFontSize * 0.25);

      const lines = wrapText(labelText, 34);
      const firstLine = lines[0] || '';
      const extraLines = lines.slice(1);
      const displayDate = formatDisplayDate(isoDate);

      // Measure max row width and scale down proportionally if wider than 92% of image
      const maxAllowedWidth = width * 0.92;
      ctx.font = `600 ${addressFontSize}px ${fontFamily}`;
      const row1NaturalWidth = pinSize + pinGap + ctx.measureText(firstLine).width;
      let widest = row1NaturalWidth;
      for (const extra of extraLines) {
        widest = Math.max(widest, ctx.measureText(extra).width);
      }
      if (widest > maxAllowedWidth && widest > 0) {
        const scale = maxAllowedWidth / widest;
        addressFontSize = Math.max(16, Math.round(addressFontSize * scale));
        dateFontSize = Math.max(14, Math.round(dateFontSize * scale));
        pinSize = Math.round(addressFontSize * 1.15);
        pinGap = Math.round(addressFontSize * 0.25);
      }

      const lineHeight = Math.round(addressFontSize * 1.22);
      const dateGap = Math.max(8, Math.round(addressFontSize * 0.28));
      const dateHeight = Math.round(dateFontSize * 1.15);
      const totalBlockHeight = lines.length * lineHeight + dateGap + dateHeight;

      // 3. Determine vertical starting Y based on global position ('top' | 'center' | 'bottom')
      let blockTopY;
      if (position === 'top' || position === 'upper') {
        blockTopY = Math.round(height * 0.08);
      } else if (position === 'center') {
        blockTopY = Math.round((height - totalBlockHeight) / 2);
      } else {
        // 'bottom' (default)
        blockTopY = Math.round(height - height * 0.10 - totalBlockHeight);
      }
      // Keep safely within image bounds
      blockTopY = Math.max(20, Math.min(height - totalBlockHeight - 20, blockTopY));

      const pinImg = await getPushpinImage();

      // 4. Draw pushpin + address + date with soft drop shadow
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
      ctx.shadowBlur = Math.max(6, Math.round(addressFontSize * 0.22));
      ctx.shadowOffsetX = Math.max(2, Math.round(addressFontSize * 0.06));
      ctx.shadowOffsetY = Math.max(2, Math.round(addressFontSize * 0.08));

      // Row 1: pushpin + first line centered horizontally
      ctx.font = `600 ${addressFontSize}px ${fontFamily}`;
      const firstLineWidth = ctx.measureText(firstLine).width;
      const row1TotalWidth = pinSize + pinGap + firstLineWidth;
      const row1StartX = (width - row1TotalWidth) / 2;
      const row1CenterY = blockTopY + lineHeight / 2;

      ctx.drawImage(
        pinImg,
        row1StartX,
        row1CenterY - pinSize / 2,
        pinSize,
        pinSize
      );

      ctx.textAlign = 'left';
      ctx.fillText(firstLine, row1StartX + pinSize + pinGap, row1CenterY);

      // Extra wrapped address lines (centered)
      ctx.textAlign = 'center';
      extraLines.forEach((line, idx) => {
        const y = blockTopY + (idx + 1) * lineHeight + lineHeight / 2;
        ctx.fillText(line, width / 2, y);
      });

      // Date line (centered below address)
      ctx.font = `600 ${dateFontSize}px ${fontFamily}`;
      const dateCenterY = blockTopY + lines.length * lineHeight + dateGap + dateHeight / 2;
      ctx.fillText(displayDate, width / 2, dateCenterY);
      ctx.restore();

      // 5. Optional Leni's Nursery watermark (bottom-right, matching WATERMARK_REFERENCE.md)
      if (applyWatermark) {
        try {
          const wmImg = await getWatermarkImage();
          const wmNaturalW = wmImg.naturalWidth || wmImg.width;
          const wmNaturalH = wmImg.naturalHeight || wmImg.height;
          // public/assets/watermark.webp is cropped cleanly to the bottom-right logo (320x240);
          // scale to ~36% of photo width so it matches WATERMARK_REFERENCE.md proportions at any resolution
          const targetW = Math.round(width * 0.36);
          const targetH = Math.round((wmNaturalH / wmNaturalW) * targetW);
          const margin = Math.max(10, Math.round(width * 0.012));
          ctx.drawImage(
            wmImg,
            width - targetW - margin,
            height - targetH - margin,
            targetW,
            targetH
          );
        } catch {
          // Skip watermark gracefully if unavailable
        }
      }

      // 6. Export high-quality JPEG Blob in memory
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to encode stamped JPEG'))),
          'image/jpeg',
          0.92
        );
      });

      const safeSlug = slugify(`${mode}-${labelText}`);
      const numPrefix = String(index + 1).padStart(2, '0');
      const fileName = `${numPrefix}_${safeSlug}.jpg`;
      const url = URL.createObjectURL(blob);

      return {
        itemIndex: index,
        mode,
        labelText,
        fileName,
        blob,
        url,
        width,
        height,
      };
    } finally {
      decoded.cleanup();
    }
  }

  global.ImageStamper = { stampTransactionImage };
})(window);
