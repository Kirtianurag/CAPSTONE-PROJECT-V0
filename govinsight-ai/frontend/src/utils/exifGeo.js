/**
 * Pure JS JPEG EXIF / GPS extractor and geospatial distance utilities
 * Used for validating geo-tagged site/work inspection photos on investigation evidence.
 */

function readAscii(view, offset, maxLen) {
  let out = '';
  for (let i = 0; i < maxLen && offset + i < view.byteLength; i++) {
    const code = view.getUint8(offset + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function readExifRational(view, offset, littleEndian) {
  if (offset < 0 || offset + 8 > view.byteLength) return null;
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  if (!den) return null;
  return num / den;
}

function readDmsCoordinates(view, offset, littleEndian) {
  const deg = readExifRational(view, offset, littleEndian);
  const min = readExifRational(view, offset + 8, littleEndian);
  const sec = readExifRational(view, offset + 16, littleEndian);
  if (deg === null || min === null || sec === null) return null;
  return deg + min / 60 + sec / 3600;
}

function normalizeExifTimestamp(raw) {
  if (!raw || typeof raw !== 'string') return null;
  // Standard EXIF format: "YYYY:MM:DD HH:MM:SS"
  const match = raw.trim().match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
  if (!match) return null;
  const iso = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseIfd(view, ifdOffset, tiffStart, littleEndian) {
  if (ifdOffset < tiffStart || ifdOffset + 2 > view.byteLength) return [];
  const count = view.getUint16(ifdOffset, littleEndian);
  const entries = [];
  for (let i = 0; i < count; i++) {
    const entryOffset = ifdOffset + 2 + i * 12;
    if (entryOffset + 12 > view.byteLength) break;
    entries.push({
      tag: view.getUint16(entryOffset, littleEndian),
      type: view.getUint16(entryOffset + 2, littleEndian),
      numValues: view.getUint32(entryOffset + 4, littleEndian),
      valueOffsetRaw: view.getUint32(entryOffset + 8, littleEndian),
      entryOffset
    });
  }
  return entries;
}

function parseTiffExif(view, tiffStart) {
  if (tiffStart + 8 > view.byteLength) return { hasGeo: false };
  const endianMarker = view.getUint16(tiffStart, false);
  const littleEndian = endianMarker === 0x4949;
  if (!littleEndian && endianMarker !== 0x4D4D) return { hasGeo: false };
  if (view.getUint16(tiffStart + 2, littleEndian) !== 0x002A) return { hasGeo: false };

  const ifd0Offset = tiffStart + view.getUint32(tiffStart + 4, littleEndian);
  const ifd0Entries = parseIfd(view, ifd0Offset, tiffStart, littleEndian);

  let gpsIfdOffset = null;
  let exifIfdOffset = null;
  let dateTimeStr = null;

  for (const e of ifd0Entries) {
    if (e.tag === 0x8825) gpsIfdOffset = tiffStart + e.valueOffsetRaw;
    else if (e.tag === 0x8769) exifIfdOffset = tiffStart + e.valueOffsetRaw;
    else if (e.tag === 0x0132 && e.numValues >= 10) {
      dateTimeStr = readAscii(view, tiffStart + e.valueOffsetRaw, e.numValues);
    }
  }

  if (exifIfdOffset) {
    const exifEntries = parseIfd(view, exifIfdOffset, tiffStart, littleEndian);
    for (const e of exifEntries) {
      if (e.tag === 0x9003 && e.numValues >= 10) {
        dateTimeStr = readAscii(view, tiffStart + e.valueOffsetRaw, e.numValues);
        break;
      }
    }
  }

  let lat = null;
  let lng = null;
  let latRef = 'N';
  let lngRef = 'E';
  let gpsDateStamp = null;

  if (gpsIfdOffset) {
    const gpsEntries = parseIfd(view, gpsIfdOffset, tiffStart, littleEndian);
    for (const e of gpsEntries) {
      if (e.tag === 1) {
        const ch = String.fromCharCode(view.getUint8(e.entryOffset + 8));
        if (ch === 'N' || ch === 'S') latRef = ch;
      } else if (e.tag === 2 && e.type === 5 && e.numValues >= 3) {
        lat = readDmsCoordinates(view, tiffStart + e.valueOffsetRaw, littleEndian);
      } else if (e.tag === 3) {
        const ch = String.fromCharCode(view.getUint8(e.entryOffset + 8));
        if (ch === 'E' || ch === 'W') lngRef = ch;
      } else if (e.tag === 4 && e.type === 5 && e.numValues >= 3) {
        lng = readDmsCoordinates(view, tiffStart + e.valueOffsetRaw, littleEndian);
      } else if (e.tag === 0x001D && e.numValues >= 10) {
        gpsDateStamp = readAscii(view, tiffStart + e.valueOffsetRaw, e.numValues);
      }
    }
  }

  if (lat !== null && latRef === 'S') lat = -Math.abs(lat);
  if (lng !== null && lngRef === 'W') lng = -Math.abs(lng);

  const validCoords =
    lat !== null &&
    lng !== null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0);

  const capturedAt = normalizeExifTimestamp(dateTimeStr)
    || (gpsDateStamp ? normalizeExifTimestamp(`${gpsDateStamp} 00:00:00`) : null);

  return {
    hasGeo: validCoords,
    latitude: validCoords ? Number(lat.toFixed(6)) : null,
    longitude: validCoords ? Number(lng.toFixed(6)) : null,
    capturedAt
  };
}

export function extractExifGeoFromBuffer(arrayBuffer) {
  try {
    if (!arrayBuffer || arrayBuffer.byteLength < 12) return { hasGeo: false };
    const view = new DataView(arrayBuffer);
    if (view.getUint16(0, false) !== 0xFFD8) return { hasGeo: false };

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      if ((marker & 0xFF00) !== 0xFF00) break;
      if (marker === 0xFFDA || marker === 0xFFD9) break;
      const segLength = view.getUint16(offset + 2, false);
      if (segLength < 2) break;

      if (
        marker === 0xFFE1 &&
        offset + 10 <= view.byteLength &&
        view.getUint8(offset + 4) === 0x45 &&
        view.getUint8(offset + 5) === 0x78 &&
        view.getUint8(offset + 6) === 0x69 &&
        view.getUint8(offset + 7) === 0x66 &&
        view.getUint8(offset + 8) === 0x00 &&
        view.getUint8(offset + 9) === 0x00
      ) {
        return parseTiffExif(view, offset + 10);
      }
      offset += 2 + segLength;
    }
  } catch {
    return { hasGeo: false };
  }
  return { hasGeo: false };
}

export async function readExifGeoFromFile(file) {
  if (!file || typeof file.arrayBuffer !== 'function') return { hasGeo: false };
  if (!/\.jpe?g$/i.test(file.name || '') && !/image\/jpe?g/i.test(file.type || '')) {
    return { hasGeo: false };
  }
  try {
    // EXIF APP1 always resides near the start of JPEG files (first 256 KB slice is sufficient)
    const slice = file.slice(0, Math.min(file.size || 0, 262144));
    const buf = await slice.arrayBuffer();
    return extractExifGeoFromBuffer(buf);
  } catch {
    return { hasGeo: false };
  }
}

export function distanceKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some(v => typeof v !== 'number' || !Number.isFinite(v))) return null;
  const toRad = d => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatFileSize(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
