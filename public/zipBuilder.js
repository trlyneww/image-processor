/* global Blob, Uint8Array, DataView, TextEncoder */

/**
 * Lightweight, zero-dependency ZIP archive builder (STORE method).
 * Ideal for JPEG photos (already compressed) and UTF-8 text files like caption.txt.
 */
(function (global) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c >>> 0;
  }

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function getDosDateTime(date) {
    const year = Math.max(1980, date.getFullYear());
    const dosTime =
      ((date.getHours() & 0x1f) << 11) |
      ((date.getMinutes() & 0x3f) << 5) |
      ((date.getSeconds() >> 1) & 0x1f);
    const dosDate =
      (((year - 1980) & 0x7f) << 9) |
      (((date.getMonth() + 1) & 0x0f) << 5) |
      (date.getDate() & 0x1f);
    return { dosTime, dosDate };
  }

  /**
   * entries: Array<{ name: string, data: Uint8Array | Blob | string }>
   * Returns Promise<Blob> of type application/zip
   */
  async function createZipBlob(entries) {
    const encoder = new TextEncoder();
    const now = new Date();
    const { dosTime, dosDate } = getDosDateTime(now);

    const fileRecords = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.name);
      let dataBytes;
      if (entry.data instanceof Uint8Array) {
        dataBytes = entry.data;
      } else if (typeof entry.data === 'string') {
        dataBytes = encoder.encode(entry.data);
      } else if (entry.data && typeof entry.data.arrayBuffer === 'function') {
        dataBytes = new Uint8Array(await entry.data.arrayBuffer());
      } else {
        dataBytes = new Uint8Array(0);
      }

      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local file header (30 bytes + name)
      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lh = new DataView(localHeader.buffer);
      lh.setUint32(0, 0x04034b50, true); // Local file header signature
      lh.setUint16(4, 20, true); // Version needed to extract
      lh.setUint16(6, 0x0800, true); // UTF-8 flag
      lh.setUint16(8, 0, true); // Compression method: 0 (STORE)
      lh.setUint16(10, dosTime, true);
      lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true);
      lh.setUint32(18, size, true);
      lh.setUint32(22, size, true);
      lh.setUint16(26, nameBytes.length, true);
      lh.setUint16(28, 0, true); // Extra field length
      localHeader.set(nameBytes, 30);

      fileRecords.push({
        nameBytes,
        dataBytes,
        localHeader,
        crc,
        size,
        offset,
      });

      offset += localHeader.length + dataBytes.length;
    }

    const centralDirParts = [];
    let centralDirSize = 0;

    for (const rec of fileRecords) {
      const cd = new Uint8Array(46 + rec.nameBytes.length);
      const dv = new DataView(cd.buffer);
      dv.setUint32(0, 0x02014b50, true); // Central directory signature
      dv.setUint16(4, 20, true); // Version made by
      dv.setUint16(6, 20, true); // Version needed
      dv.setUint16(8, 0x0800, true); // UTF-8 flag
      dv.setUint16(10, 0, true); // Compression: STORE
      dv.setUint16(12, dosTime, true);
      dv.setUint16(14, dosDate, true);
      dv.setUint32(16, rec.crc, true);
      dv.setUint32(20, rec.size, true);
      dv.setUint32(24, rec.size, true);
      dv.setUint16(28, rec.nameBytes.length, true);
      dv.setUint16(30, 0, true); // Extra length
      dv.setUint16(32, 0, true); // Comment length
      dv.setUint16(34, 0, true); // Disk number start
      dv.setUint16(36, 0, true); // Internal attrs
      dv.setUint32(38, 0, true); // External attrs
      dv.setUint32(42, rec.offset, true); // Relative offset of local header
      cd.set(rec.nameBytes, 46);

      centralDirParts.push(cd);
      centralDirSize += cd.length;
    }

    // End of central directory record (22 bytes)
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true); // Disk number
    ev.setUint16(6, 0, true); // Start disk
    ev.setUint16(8, fileRecords.length, true);
    ev.setUint16(10, fileRecords.length, true);
    ev.setUint32(12, centralDirSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true); // Comment length

    const allParts = [];
    for (const rec of fileRecords) {
      allParts.push(rec.localHeader, rec.dataBytes);
    }
    for (const cd of centralDirParts) {
      allParts.push(cd);
    }
    allParts.push(eocd);

    return new Blob(allParts, { type: 'application/zip' });
  }

  global.ZipBuilder = { createZipBlob };
})(window);
